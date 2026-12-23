import 'dart:async';
import 'dart:collection';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

const String kHost = 'tradeindia.ltd';
const String kLoginUrl = 'https://www.tradeindia.ltd/app';

/// The bare domain redirects to www, so both count as the site.
bool _isSiteHost(String host) => host == kHost || host == 'www.$kHost';

/// Absolute cap on a signed-in session. The webview is signed out this long
/// after login regardless of activity.
const Duration kSessionTimeout = Duration(minutes: 30);
const String _kSessionStartedAtKey = 'session_started_at';

/// Downloads are relayed through the page as base64, so cap them well below
/// the point where that would strain memory.
const int kMaxDownloadBytes = 25 * 1024 * 1024;

const Color kGold = Color(0xFFD3A82F);
const Color kBackground = Color(0xFF0B0B0F);

const MethodChannel _downloadChannel =
    MethodChannel('in.globalfxtrader.app/downloads');

/// Routes browser-initiated downloads back to Dart. `blob:` and `data:` URLs
/// never reach Android's DownloadListener, and same-origin http(s) downloads
/// need the page's cookies, so both are re-fetched inside the page and handed
/// over as base64.
const String _kDownloadHookJs = r'''
(function () {
  if (window.__gfxDl) return;
  window.__gfxDl = true;
  var MAX = 26214400;

  function fail(msg) {
    try {
      window.flutter_inappwebview.callHandler('gfxSaveError', String(msg));
    } catch (e) {}
  }

  function deliver(blob, filename) {
    if (blob.size > MAX) {
      fail('This file is too large to save from inside the app.');
      return;
    }
    var fr = new FileReader();
    fr.onloadend = function () {
      try {
        window.flutter_inappwebview.callHandler(
          'gfxSaveFile', fr.result, filename || 'download', blob.type || '');
      } catch (e) { fail(e); }
    };
    fr.onerror = function () { fail('Could not read the file.'); };
    fr.readAsDataURL(blob);
  }

  // The pages that export a QR or CSV revoke their object URL on the line
  // right after click(), which would race the asynchronous read below. Holding
  // the Blob itself means revocation no longer matters.
  var blobs = new Map();
  var origCreate = URL.createObjectURL;
  URL.createObjectURL = function (obj) {
    var url = origCreate.call(URL, obj);
    try { if (obj instanceof Blob) blobs.set(url, obj); } catch (e) {}
    return url;
  };
  var origRevoke = URL.revokeObjectURL;
  URL.revokeObjectURL = function (url) {
    setTimeout(function () { blobs.delete(url); }, 60000);
    return origRevoke.call(URL, url);
  };

  function fetchAndSave(url, filename) {
    try {
      var held = blobs.get(url);
      if (held) { deliver(held, filename); return; }
      fetch(url, { credentials: 'include' })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.blob();
        })
        .then(function (b) { deliver(b, filename); })
        .catch(fail);
    } catch (e) { fail(e); }
  }
  window.__gfxFetchAndSave = fetchAndSave;

  function isInline(href) {
    return typeof href === 'string' &&
      (href.lastIndexOf('blob:', 0) === 0 || href.lastIndexOf('data:', 0) === 0);
  }

  function nameFor(a) {
    var n = a.getAttribute('download');
    if (n) return n;
    try {
      var p = new URL(a.href, location.href).pathname.split('/').pop();
      if (p) return p;
    } catch (e) {}
    return 'download';
  }

  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    try {
      if (this.hasAttribute('download') && isInline(this.href)) {
        fetchAndSave(this.href, nameFor(this));
        return;
      }
    } catch (e) {}
    return origClick.apply(this, arguments);
  };

  document.addEventListener('click', function (e) {
    var t = e.target;
    var a = t && t.closest ? t.closest('a[download]') : null;
    if (a && isInline(a.href)) {
      e.preventDefault();
      fetchAndSave(a.href, nameFor(a));
    }
  }, true);
})();
''';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    statusBarIconBrightness: Brightness.light,
    systemNavigationBarColor: kBackground,
    systemNavigationBarIconBrightness: Brightness.light,
  ));
  runApp(const GlobalFxApp());
}

class GlobalFxApp extends StatelessWidget {
  const GlobalFxApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Trade India',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: kBackground,
        colorScheme: ColorScheme.fromSeed(
          seedColor: kGold,
          brightness: Brightness.dark,
        ),
      ),
      home: const WebShell(),
    );
  }
}

class WebShell extends StatefulWidget {
  const WebShell({super.key});

  @override
  State<WebShell> createState() => _WebShellState();
}

class _WebShellState extends State<WebShell> with WidgetsBindingObserver {
  InAppWebViewController? _controller;
  PullToRefreshController? _pullToRefresh;
  Timer? _sessionTimer;

  bool _booting = true;
  bool _offline = false;
  String _errorMessage = '';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _pullToRefresh = PullToRefreshController(
      settings: PullToRefreshSettings(color: kGold, backgroundColor: kBackground),
      onRefresh: () async {
        await _controller?.reload();
      },
    );
    _sessionTimer = Timer.periodic(
      const Duration(seconds: 30),
      (_) => _enforceSessionTimeout(),
    );
    _enforceSessionTimeout();
  }

  @override
  void dispose() {
    _sessionTimer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // A Dart timer does not run reliably while backgrounded, so the elapsed
    // time is re-checked against the stored login timestamp on every resume.
    if (state == AppLifecycleState.resumed) {
      _enforceSessionTimeout();
    }
  }

  bool _isSignedOutPath(String path) {
    return path == '/app' || path == '/app/' || path == '/app/signup';
  }

  /// The admin panel is deliberately web-only, so the shell refuses to load it.
  bool _isAdminPath(String path) {
    return path == '/admin' || path.startsWith('/admin/');
  }

  /// Signing in as an admin from the app is blocked too. This drops the session
  /// rather than only bouncing the route: the signed-in /app screen sends an
  /// admin straight back to /admin, which would otherwise ping-pong forever.
  Future<void> _rejectAdminRoute() async {
    await _signOut('The admin panel is available on the website only.');
  }

  Future<void> _trackSession(WebUri? url) async {
    if (url == null || !_isSiteHost(url.host)) return;
    final path = url.path;
    final prefs = await SharedPreferences.getInstance();
    if (_isSignedOutPath(path)) {
      await prefs.remove(_kSessionStartedAtKey);
      return;
    }
    if (!path.startsWith('/app')) return;
    if (!prefs.containsKey(_kSessionStartedAtKey)) {
      await prefs.setInt(
          _kSessionStartedAtKey, DateTime.now().millisecondsSinceEpoch);
    }
  }

  Future<void> _enforceSessionTimeout() async {
    final prefs = await SharedPreferences.getInstance();
    final startedAt = prefs.getInt(_kSessionStartedAtKey);
    if (startedAt == null) return;
    final elapsed = DateTime.now()
        .difference(DateTime.fromMillisecondsSinceEpoch(startedAt));
    if (elapsed < kSessionTimeout) return;
    await _signOut('Session expired. Please sign in again.');
  }

  Future<void> _signOut(String message) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_kSessionStartedAtKey);
    // The site keeps no auth state in web storage - it reads /api/auth/me with
    // an httpOnly cookie - so dropping cookies is the whole sign-out. Leaving
    // localStorage alone preserves the user's theme choice.
    await CookieManager.instance().deleteAllCookies();
    await _controller?.loadUrl(
      urlRequest: URLRequest(url: WebUri(kLoginUrl)),
    );
    _notify(message);
  }

  void _notify(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        content: Text(message),
        backgroundColor: const Color(0xFF1A1A20),
        behavior: SnackBarBehavior.floating,
      ));
  }

  Future<void> _handleSave(List<dynamic> args) async {
    try {
      final dataUrl = args.isNotEmpty ? args[0] as String? : null;
      if (dataUrl == null) return;
      final comma = dataUrl.indexOf(',');
      if (comma < 0) {
        _notify('Download failed.');
        return;
      }
      final bytes = base64Decode(dataUrl.substring(comma + 1));
      if (bytes.length > kMaxDownloadBytes) {
        _notify('This file is too large to save from inside the app.');
        return;
      }
      final requested = args.length > 1 ? args[1] as String? : null;
      final mime = (args.length > 2 ? args[2] as String? : null) ?? '';
      final filename = _safeFilename(requested, mime);

      final saved = await _downloadChannel.invokeMethod<String>(
        'saveToDownloads',
        {'bytes': bytes, 'filename': filename, 'mime': mime},
      );
      _notify('Saved to Downloads: ${saved ?? filename}');
    } on PlatformException catch (e) {
      _notify('Could not save the file: ${e.message ?? e.code}');
    } catch (_) {
      _notify('Could not save the file.');
    }
  }

  String _safeFilename(String? requested, String mime) {
    var name = (requested ?? '').trim();
    name = name.replaceAll(RegExp(r'[\\/:*?"<>|]'), '_');
    if (name.isEmpty) name = 'download';
    if (!name.contains('.')) {
      const extByMime = {
        'image/png': '.png',
        'image/jpeg': '.jpg',
        'image/webp': '.webp',
        'application/pdf': '.pdf',
        'text/csv': '.csv',
        'application/vnd.android.package-archive': '.apk',
      };
      name += extByMime[mime.split(';').first.trim()] ?? '';
    }
    return name;
  }

  Future<void> _openExternally(Uri uri) async {
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {
      _notify('No app available to open this link.');
    }
  }

  Future<void> _reload() async {
    setState(() {
      _offline = false;
      _booting = true;
    });
    final controller = _controller;
    if (controller == null) return;
    final current = await controller.getUrl();
    await controller.loadUrl(
      urlRequest: URLRequest(url: current ?? WebUri(kLoginUrl)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        final controller = _controller;
        if (controller != null && await controller.canGoBack()) {
          await controller.goBack();
          return;
        }
        if (mounted) {
          await SystemNavigator.pop();
        }
      },
      child: Scaffold(
        backgroundColor: kBackground,
        body: SafeArea(
          child: Stack(
            children: [
              InAppWebView(
                initialUrlRequest: URLRequest(url: WebUri(kLoginUrl)),
                pullToRefreshController: _pullToRefresh,
                initialUserScripts: UnmodifiableListView([
                  UserScript(
                    source: _kDownloadHookJs,
                    injectionTime:
                        UserScriptInjectionTime.AT_DOCUMENT_START,
                  ),
                ]),
                initialSettings: InAppWebViewSettings(
                  javaScriptEnabled: true,
                  domStorageEnabled: true,
                  databaseEnabled: true,
                  cacheEnabled: true,
                  useOnDownloadStart: true,
                  useShouldOverrideUrlLoading: true,
                  mediaPlaybackRequiresUserGesture: false,
                  supportMultipleWindows: false,
                  javaScriptCanOpenWindowsAutomatically: false,
                  allowFileAccess: true,
                  allowContentAccess: true,
                  useHybridComposition: true,
                  transparentBackground: false,
                  supportZoom: false,
                  disableDefaultErrorPage: true,
                  applicationNameForUserAgent: 'GlobalFXApp/1.0',
                ),
                onWebViewCreated: (controller) {
                  _controller = controller;
                  controller.addJavaScriptHandler(
                    handlerName: 'gfxSaveFile',
                    callback: (args) => _handleSave(args),
                  );
                  controller.addJavaScriptHandler(
                    handlerName: 'gfxSaveError',
                    callback: (args) {
                      _notify(args.isNotEmpty
                          ? '${args.first}'
                          : 'Download failed.');
                    },
                  );
                },
                shouldOverrideUrlLoading: (controller, action) async {
                  final uri = action.request.url;
                  if (uri == null) return NavigationActionPolicy.ALLOW;
                  // Anything that is not a web page (UPI intents, tel:,
                  // mailto:, WhatsApp) belongs to another app.
                  if (uri.scheme != 'http' && uri.scheme != 'https') {
                    await _openExternally(uri);
                    return NavigationActionPolicy.CANCEL;
                  }
                  if (_isSiteHost(uri.host) && _isAdminPath(uri.path)) {
                    // Not awaited: the policy has to be returned synchronously
                    // enough that the blocked load never starts.
                    unawaited(_rejectAdminRoute());
                    return NavigationActionPolicy.CANCEL;
                  }
                  return NavigationActionPolicy.ALLOW;
                },
                onDownloadStartRequest: (controller, request) async {
                  final url = request.url.toString();
                  final suggested = request.suggestedFilename ?? '';
                  // Re-fetch inside the page so session cookies apply.
                  await controller.evaluateJavascript(
                    source: 'window.__gfxFetchAndSave('
                        '${jsonEncode(url)},${jsonEncode(suggested)});',
                  );
                },
                onPermissionRequest: (controller, request) async {
                  return PermissionResponse(
                    resources: request.resources,
                    action: PermissionResponseAction.GRANT,
                  );
                },
                onLoadStop: (controller, url) async {
                  _pullToRefresh?.endRefreshing();
                  await _trackSession(url);
                  await _enforceSessionTimeout();
                  if (mounted) setState(() => _booting = false);
                },
                // The site is a Next.js app, so signing in swaps routes through
                // the History API without a page load. onLoadStop alone would
                // never observe the move off the login screen.
                onUpdateVisitedHistory: (controller, url, isReload) async {
                  // Next.js moves to /admin through the History API, which
                  // never reaches shouldOverrideUrlLoading - catch it here.
                  if (url != null &&
                      _isSiteHost(url.host) &&
                      _isAdminPath(url.path)) {
                    await _rejectAdminRoute();
                    return;
                  }
                  await _trackSession(url);
                  await _enforceSessionTimeout();
                },
                onReceivedError: (controller, request, error) async {
                  _pullToRefresh?.endRefreshing();
                  if (!request.isForMainFrame.isTrue()) return;
                  // A cancelled load is normal during redirects and must not
                  // replace the page with the offline screen.
                  if (error.type == WebResourceErrorType.CANCELLED) return;
                  if (!mounted) return;
                  setState(() {
                    _offline = true;
                    _booting = false;
                    _errorMessage = error.description;
                  });
                },
                onReceivedHttpError: (controller, request, response) async {
                  _pullToRefresh?.endRefreshing();
                  if (!request.isForMainFrame.isTrue()) return;
                  final status = response.statusCode ?? 0;
                  if (status < 500) return;
                  if (!mounted) return;
                  setState(() {
                    _offline = true;
                    _booting = false;
                    _errorMessage = 'Server error ($status).';
                  });
                },
              ),
              if (_booting && !_offline) const _Splash(),
              if (_offline)
                _ErrorView(message: _errorMessage, onRetry: _reload),
            ],
          ),
        ),
      ),
    );
  }
}

extension on bool? {
  bool isTrue() => this ?? false;
}

class _Splash extends StatelessWidget {
  const _Splash();

  @override
  Widget build(BuildContext context) {
    return Container(
      color: kBackground,
      alignment: Alignment.center,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: Image.asset(
              'assets/logo.png',
              width: 96,
              height: 96,
              fit: BoxFit.cover,
            ),
          ),
          const SizedBox(height: 26),
          const SizedBox(
            width: 22,
            height: 22,
            child: CircularProgressIndicator(strokeWidth: 2, color: kGold),
          ),
        ],
      ),
    );
  }
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({required this.message, required this.onRetry});

  final String message;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: kBackground,
      alignment: Alignment.center,
      padding: const EdgeInsets.symmetric(horizontal: 32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.wifi_off_rounded, color: kGold, size: 44),
          const SizedBox(height: 18),
          const Text(
            "Can't reach Trade India",
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            message.isEmpty ? 'Check your connection and try again.' : message,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 13, color: Colors.white60),
          ),
          const SizedBox(height: 22),
          FilledButton(
            onPressed: onRetry,
            style: FilledButton.styleFrom(
              backgroundColor: kGold,
              foregroundColor: Colors.black,
              padding:
                  const EdgeInsets.symmetric(horizontal: 34, vertical: 13),
              shape: const StadiumBorder(),
            ),
            child: const Text('Retry',
                style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }
}
