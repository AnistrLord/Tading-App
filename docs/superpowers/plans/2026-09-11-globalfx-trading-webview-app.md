# Global FX Trading WebView App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a new standalone Flutter WebView app at
`/home/thinkpad/projects/globalfx_trading_app` that loads
`https://globalfxtrading.in/app`, cloned from the existing
`/home/thinkpad/projects/globle_fx_app` template with only identity/branding
swapped.

**Architecture:** Single-screen Flutter app (`WebViewWidget` +
`WebViewController` from `webview_flutter`) with a loading spinner and an
error/retry screen, wrapped in a dark/gold `MaterialApp` theme. No backend,
no state management, no tests beyond `flutter analyze` / build verification
(this is a config/branding clone of an existing working template, not new
application logic).

**Tech Stack:** Flutter 3.35.6 (at `~/dev-tools/flutter`, on PATH after
`source ~/.flutter_env`), Dart ^3.9.2, `webview_flutter ^4.10.0`,
`flutter_launcher_icons` (dev dependency, new), Python 3 + Pillow (already
installed, `python3 -c "import PIL"` succeeds) for icon generation, Android
SDK 35 (already configured, `flutter doctor` shows Android toolchain ✓, no
device/emulator attached so verification is build-only, not run-time). No
`git` repo for this project (the template `globle_fx_app` has none either —
stay consistent, don't `git init`).

## Global Constraints

- Project path: `/home/thinkpad/projects/globalfx_trading_app`
- Dart/Flutter package name: `globalfx_trading`
- Start URL: `https://globalfxtrading.in/app` (exact string, used verbatim
  as `kStartUrl` in `lib/main.dart`)
- App label (Android `android:label`, iOS `CFBundleDisplayName` and
  `CFBundleName`, and `MaterialApp.title`): `Global FX`
- Android applicationId / namespace and iOS bundle id: `com.globalfxtrading.app`
- Theme: dark `ColorScheme.fromSeed(seedColor: Color(0xFFD4AF37), brightness: Brightness.dark)`, Material 3 — copied verbatim from the template
- Loading/error screen background: `Color(0xFF0B0B0F)` — copied verbatim
- Icon: solid background `#0B0B0F`, gold `#D4AA38` 2px-equivalent circle
  border and serif "G" glyph, centered, generated as a 1024x1024 PNG and run
  through `flutter_launcher_icons` for all Android/iOS sizes
- Platforms: `android` and `ios` (both scaffolded; iOS cannot be built/run
  on this Linux machine, so iOS verification is limited to inspecting
  generated config files, not building)
- Every `flutter`/`dart` command must run with the SDK on `PATH`:
  prefix commands with `source /home/thinkpad/.flutter_env &&`

---

### Task 1: Scaffold the Flutter project and verify it builds clean

**Files:**
- Create: `/home/thinkpad/projects/globalfx_trading_app/` (entire tree, via `flutter create`)

**Interfaces:**
- Produces: a default Flutter project at that path with `pubspec.yaml` name
  `globalfx_trading`, `android/` (applicationId
  `com.globalfxtrading.globalfx_trading` — will be corrected in Task 3) and
  `ios/` directories, default `lib/main.dart` counter app. Later tasks
  overwrite `lib/main.dart`, edit `android/app/build.gradle.kts`,
  `android/app/src/main/AndroidManifest.xml`, and the iOS project files.

- [ ] **Step 1: Run `flutter create`**

```bash
source /home/thinkpad/.flutter_env && flutter create \
  --org com.globalfxtrading \
  --project-name globalfx_trading \
  --platforms android,ios \
  /home/thinkpad/projects/globalfx_trading_app
```

- [ ] **Step 2: Verify the default project analyzes clean**

Run:
```bash
source /home/thinkpad/.flutter_env && cd /home/thinkpad/projects/globalfx_trading_app && flutter analyze
```
Expected: `No issues found!`

- [ ] **Step 3: Verify expected top-level structure exists**

Run: `ls /home/thinkpad/projects/globalfx_trading_app`
Expected: output includes `pubspec.yaml`, `lib`, `android`, `ios`

(No commit — this project has no git repo, matching the `globle_fx_app`
template.)

---

### Task 2: Replace app logic with the WebView shell

**Files:**
- Modify: `/home/thinkpad/projects/globalfx_trading_app/pubspec.yaml`
- Modify: `/home/thinkpad/projects/globalfx_trading_app/lib/main.dart`

**Interfaces:**
- Consumes: nothing from Task 1 beyond the scaffolded project existing.
- Produces: a running `GlobleFxApp`-equivalent widget tree (renamed
  `GlobalFxApp`) that later tasks don't need to touch again. `kStartUrl`
  constant is the single source of truth for the wrapped URL.

- [ ] **Step 1: Add the `webview_flutter` dependency**

Edit `pubspec.yaml`'s `dependencies:` block to add, right after the
`cupertino_icons` line:

```yaml
  webview_flutter: ^4.10.0
```

- [ ] **Step 2: Fetch packages and verify resolution**

Run:
```bash
source /home/thinkpad/.flutter_env && cd /home/thinkpad/projects/globalfx_trading_app && flutter pub get
```
Expected: exits 0, `Got dependencies!` (or similar), no version solve
failure.

- [ ] **Step 3: Replace `lib/main.dart` with the WebView shell**

Replace the entire file contents with:

```dart
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

const String kStartUrl = 'https://globalfxtrading.in/app';

void main() {
  runApp(const GlobalFxApp());
}

class GlobalFxApp extends StatelessWidget {
  const GlobalFxApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Global FX',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFD4AF37),
          brightness: Brightness.dark,
        ),
        useMaterial3: true,
      ),
      home: const WebViewHome(),
    );
  }
}

class WebViewHome extends StatefulWidget {
  const WebViewHome({super.key});

  @override
  State<WebViewHome> createState() => _WebViewHomeState();
}

class _WebViewHomeState extends State<WebViewHome> {
  late final WebViewController _controller;
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFF0B0B0F))
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (_) {
            setState(() {
              _isLoading = true;
              _errorMessage = null;
            });
          },
          onPageFinished: (_) {
            setState(() => _isLoading = false);
          },
          onWebResourceError: (error) {
            setState(() {
              _isLoading = false;
              _errorMessage = error.description;
            });
          },
        ),
      )
      ..loadRequest(Uri.parse(kStartUrl));
  }

  Future<void> _reload() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    await _controller.reload();
  }

  Future<bool> _handleBack() async {
    if (await _controller.canGoBack()) {
      await _controller.goBack();
      return false;
    }
    return true;
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        final shouldPop = await _handleBack();
        if (shouldPop && context.mounted) {
          Navigator.of(context).maybePop();
        }
      },
      child: Scaffold(
        body: SafeArea(
          child: Stack(
            children: [
              WebViewWidget(controller: _controller),
              if (_isLoading)
                const Center(child: CircularProgressIndicator()),
              if (_errorMessage != null)
                Container(
                  color: const Color(0xFF0B0B0F),
                  alignment: Alignment.center,
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.wifi_off, size: 48, color: Colors.white54),
                      const SizedBox(height: 16),
                      const Text(
                        'Unable to load Global FX',
                        style: TextStyle(color: Colors.white, fontSize: 18),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        _errorMessage!,
                        textAlign: TextAlign.center,
                        style: const TextStyle(color: Colors.white54, fontSize: 13),
                      ),
                      const SizedBox(height: 20),
                      ElevatedButton(
                        onPressed: _reload,
                        child: const Text('Retry'),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
```

- [ ] **Step 4: Remove the default counter widget test (it references the old counter app and will fail to compile)**

Run: `rm /home/thinkpad/projects/globalfx_trading_app/test/widget_test.dart`

- [ ] **Step 5: Verify it analyzes clean**

Run:
```bash
source /home/thinkpad/.flutter_env && cd /home/thinkpad/projects/globalfx_trading_app && flutter analyze
```
Expected: `No issues found!`

---

### Task 3: Set Android identity (package id + label)

**Files:**
- Modify: `/home/thinkpad/projects/globalfx_trading_app/android/app/build.gradle.kts`
- Modify: `/home/thinkpad/projects/globalfx_trading_app/android/app/src/main/AndroidManifest.xml`

**Interfaces:**
- Consumes: nothing from Task 2.
- Produces: `applicationId`/`namespace` = `com.globalfxtrading.app`,
  `android:label` = `Global FX`, both readable by Task 6's build
  verification.

- [ ] **Step 1: Set the namespace and applicationId**

In `android/app/build.gradle.kts`, find:
```kotlin
    namespace = "com.globalfxtrading.globalfx_trading"
```
Replace with:
```kotlin
    namespace = "com.globalfxtrading.app"
```

Find:
```kotlin
        applicationId = "com.globalfxtrading.globalfx_trading"
```
Replace with:
```kotlin
        applicationId = "com.globalfxtrading.app"
```

- [ ] **Step 2: Set the app label**

In `android/app/src/main/AndroidManifest.xml`, find:
```xml
        android:label="globalfx_trading_app"
```
(the exact default label text may vary — it's whatever `flutter create`
wrote; replace whatever string is in that `android:label="..."` attribute)

Replace with:
```xml
        android:label="Global FX"
```

- [ ] **Step 3: Verify the values landed**

Run:
```bash
grep -n "applicationId\|namespace" /home/thinkpad/projects/globalfx_trading_app/android/app/build.gradle.kts
grep -n "android:label" /home/thinkpad/projects/globalfx_trading_app/android/app/src/main/AndroidManifest.xml
```
Expected: both `namespace` and `applicationId` show
`"com.globalfxtrading.app"`; `android:label` shows `"Global FX"`.

---

### Task 4: Set iOS identity (bundle id + display name)

**Files:**
- Modify: `/home/thinkpad/projects/globalfx_trading_app/ios/Runner.xcodeproj/project.pbxproj`
- Modify: `/home/thinkpad/projects/globalfx_trading_app/ios/Runner/Info.plist`

**Interfaces:**
- Consumes: nothing from Task 3.
- Produces: `PRODUCT_BUNDLE_IDENTIFIER` = `com.globalfxtrading.app` (all
  build configs), `CFBundleDisplayName` and `CFBundleName` = `Global FX`.
  Not build-verified in this plan (no Mac available) — verified by
  grep/text inspection only.

- [ ] **Step 1: Replace the bundle identifier in the Xcode project file**

Run:
```bash
sed -i 's/PRODUCT_BUNDLE_IDENTIFIER = com\.globalfxtrading\.globalfx_trading/PRODUCT_BUNDLE_IDENTIFIER = com.globalfxtrading.app/g' \
  /home/thinkpad/projects/globalfx_trading_app/ios/Runner.xcodeproj/project.pbxproj
```

This must replace all 3 occurrences (Debug/Release/Profile build
configurations for the `Runner` target — the `RunnerTests` target's
identifier, e.g. `com.globalfxtrading.globalfx_trading.RunnerTests`, is
left alone since it's a test bundle, not the app).

- [ ] **Step 2: Set the display name and bundle name in Info.plist**

In `ios/Runner/Info.plist`, find:
```xml
	<key>CFBundleDisplayName</key>
	<string>Globalfx Trading</string>
```
Replace with:
```xml
	<key>CFBundleDisplayName</key>
	<string>Global FX</string>
```

Find:
```xml
	<key>CFBundleName</key>
	<string>globalfx_trading</string>
```
Replace with:
```xml
	<key>CFBundleName</key>
	<string>Global FX</string>
```

(If `CFBundleDisplayName` is not already present in the default
`Info.plist`, add both keys as a pair right after the existing
`CFBundleName` entry.)

- [ ] **Step 3: Verify the values landed**

Run:
```bash
grep -n "PRODUCT_BUNDLE_IDENTIFIER" /home/thinkpad/projects/globalfx_trading_app/ios/Runner.xcodeproj/project.pbxproj
grep -n -A1 "CFBundleDisplayName\|CFBundleName" /home/thinkpad/projects/globalfx_trading_app/ios/Runner/Info.plist
```
Expected: every non-test `PRODUCT_BUNDLE_IDENTIFIER` line reads
`com.globalfxtrading.app`; `CFBundleDisplayName` and `CFBundleName` both
show `Global FX`.

---

### Task 5: Generate the app icon and wire up `flutter_launcher_icons`

**Files:**
- Create: `/home/thinkpad/projects/globalfx_trading_app/assets/icon/icon.png`
- Modify: `/home/thinkpad/projects/globalfx_trading_app/pubspec.yaml`

**Interfaces:**
- Consumes: nothing from Task 4.
- Produces: regenerated files under
  `android/app/src/main/res/mipmap-*/ic_launcher.png` (+ adaptive icon
  foreground/background under `mipmap-anydpi-v26` and
  `drawable*/ic_launcher_background.png` or `ic_launcher_foreground.png`
  depending on tool defaults) and `ios/Runner/Assets.xcassets/AppIcon.appiconset/`.
  Verified by file-size/hash diff against the template's default icons in
  Task 6.

- [ ] **Step 1: Write the icon-generation script**

Create `/home/thinkpad/projects/globalfx_trading_app/generate_icon.py`:

```python
from PIL import Image, ImageDraw, ImageFont

SIZE = 1024
BG = (11, 11, 15, 255)        # #0B0B0F
GOLD = (212, 170, 56, 255)    # #D4AA38

img = Image.new("RGBA", (SIZE, SIZE), BG)
draw = ImageDraw.Draw(img)

border_width = 22
margin = 80
draw.ellipse(
    [margin, margin, SIZE - margin, SIZE - margin],
    outline=GOLD,
    width=border_width,
)

font = None
for path in (
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
):
    try:
        font = ImageFont.truetype(path, 560)
        break
    except OSError:
        continue
if font is None:
    font = ImageFont.load_default()

text = "G"
bbox = draw.textbbox((0, 0), text, font=font)
text_w = bbox[2] - bbox[0]
text_h = bbox[3] - bbox[1]
draw.text(
    ((SIZE - text_w) / 2 - bbox[0], (SIZE - text_h) / 2 - bbox[1]),
    text,
    fill=GOLD,
    font=font,
)

img.save("assets/icon/icon.png")
print("wrote assets/icon/icon.png", img.size)
```

- [ ] **Step 2: Run it**

```bash
mkdir -p /home/thinkpad/projects/globalfx_trading_app/assets/icon
cd /home/thinkpad/projects/globalfx_trading_app && python3 generate_icon.py
```
Expected: prints `wrote assets/icon/icon.png (1024, 1024)`.

- [ ] **Step 3: Add `flutter_launcher_icons` and its config to `pubspec.yaml`**

Add to `dev_dependencies:` (alongside `flutter_lints`):
```yaml
  flutter_launcher_icons: ^0.14.3
```

Add a new top-level section (after the `flutter:` section):
```yaml
flutter_launcher_icons:
  android: true
  ios: true
  image_path: "assets/icon/icon.png"
  adaptive_icon_background: "#0B0B0F"
  adaptive_icon_foreground: "assets/icon/icon.png"
```

- [ ] **Step 4: Fetch the new dev dependency**

```bash
source /home/thinkpad/.flutter_env && cd /home/thinkpad/projects/globalfx_trading_app && flutter pub get
```
Expected: exits 0, `flutter_launcher_icons` listed as fetched.

- [ ] **Step 5: Generate the launcher icons**

```bash
source /home/thinkpad/.flutter_env && cd /home/thinkpad/projects/globalfx_trading_app && dart run flutter_launcher_icons
```
Expected: output ending in something like
`✓ Successfully generated launcher icons`

- [ ] **Step 6: Verify the icon files were rewritten**

Run:
```bash
find /home/thinkpad/projects/globalfx_trading_app/android/app/src/main/res -iname "ic_launcher*.png" -newer /home/thinkpad/projects/globalfx_trading_app/generate_icon.py
```
Expected: lists at least one file per `mipmap-*` density (mdpi, hdpi,
xhdpi, xxhdpi, xxxhdpi) — confirms they were regenerated after the icon
script ran.

---

### Task 6: Build and verify the finished app

**Files:**
- None created/modified — verification only.

**Interfaces:**
- Consumes: the fully configured project from Tasks 1–5.
- Produces: `build/app/outputs/flutter-apk/app-debug.apk`.

- [ ] **Step 1: Run analyze one final time**

```bash
source /home/thinkpad/.flutter_env && cd /home/thinkpad/projects/globalfx_trading_app && flutter analyze
```
Expected: `No issues found!`

- [ ] **Step 2: Build the debug APK**

```bash
source /home/thinkpad/.flutter_env && cd /home/thinkpad/projects/globalfx_trading_app && flutter build apk --debug
```
Expected: exits 0, ends with `Built build/app/outputs/flutter-apk/app-debug.apk`.

- [ ] **Step 3: Confirm the URL, label, and package id are baked into the build**

```bash
grep -n "kStartUrl" /home/thinkpad/projects/globalfx_trading_app/lib/main.dart
grep -n "android:label" /home/thinkpad/projects/globalfx_trading_app/android/app/src/main/AndroidManifest.xml
grep -n "applicationId" /home/thinkpad/projects/globalfx_trading_app/android/app/build.gradle.kts
ls -la /home/thinkpad/projects/globalfx_trading_app/build/app/outputs/flutter-apk/app-debug.apk
```
Expected: `kStartUrl` = `https://globalfxtrading.in/app`, `android:label`
= `Global FX`, `applicationId` = `com.globalfxtrading.app`, and the APK
file exists with a non-zero size.

- [ ] **Step 4: Report the result**

No commit (no git repo for this project). Report to the user: APK path,
confirmation of URL/label/package id, and that iOS was configured but not
built (no Mac available in this environment).
