# Global FX Trading WebView App

## Purpose

Produce a second Flutter WebView shell app, cloned from the existing
`globle_fx_app` template (`/home/thinkpad/projects/globle_fx_app`), that wraps
a different live URL: `https://globalfxtrading.in/app`. This is a template
clone with identity/branding swaps, not new construction — the WebView logic,
theme, and screen structure carry over unchanged.

## Scope

**New project**: `/home/thinkpad/projects/globalfx_trading_app`
Dart package name: `globalfx_trading`

**Reused as-is from `globle_fx_app`**:
- `lib/main.dart` WebView logic: `WebViewController` setup, loading spinner,
  `onWebResourceError` error screen with Retry button, `PopScope` back-button
  handling that delegates to `WebViewController.canGoBack()`/`goBack()`.
- `ThemeData`: dark `ColorScheme.fromSeed` with gold seed color `0xFFD4AF37`,
  Material 3.
- Loading/error screen background: `0xFF0B0B0F`.
- `webview_flutter: ^4.10.0` dependency and Android project structure/gradle
  setup pattern.

**Changed for this app**:
- `kStartUrl` → `https://globalfxtrading.in/app`
- App label → `Global FX` (Android `android:label` in
  `AndroidManifest.xml`; iOS `CFBundleDisplayName` in `Info.plist`)
- `MaterialApp.title` → `Global FX`
- Android `applicationId` / iOS bundle id → `com.globalfxtrading.app`
- App icon: newly generated PNG (see below), applied via
  `flutter_launcher_icons` to all Android density buckets, the Android
  adaptive icon, and iOS icon sizes.
- Add `ios/` platform scaffolding (the template only has `android/`).

## App Icon

The trading-app landing page has no image logo file — the brand mark at
`components/site-header.tsx` is CSS-drawn (`app/globals.css:220-248`): a
circle, 2px gold border (`gold-bright` var), serif "G" centered, on the
site's dark background, next to text "Globle FX".

Since there's no source image to reuse, generate a new PNG icon that
reproduces this same visual mark:
- Circle badge, gold border/text color `#d4aa38` (matching the site's
  `.brand b` color and the template's `0xFFD4AF37` seed)
- Serif "G" (Georgia-style), centered
- Solid dark background `#0B0B0F` (matches template's loading/error
  background, not transparent — so the launcher icon reads correctly against
  any home-screen wallpaper)
- Run through `flutter_launcher_icons` to produce all Android
  (mipmap-* densities + adaptive icon foreground/background) and iOS
  (`AppIcon.appiconset`) sizes from the one source image.

## Out of scope

- No changes to the existing `globle_fx_app` project.
- No changes to this Next.js trading-app repo's code.
- No iOS build/signing on this machine (Linux) — `ios/` is scaffolded and
  configured, but building/testing the iOS target requires a Mac.
- No app store listing/publishing work.

## Testing

- `flutter analyze` and `flutter pub get` succeed with no errors.
- `flutter build apk` produces a working Android APK; manually verify (via
  `flutter run` on an emulator/device, or by inspecting the built APK) that
  it loads `https://globalfxtrading.in/app`, shows the loading spinner, and
  the launcher icon matches the intended design.
