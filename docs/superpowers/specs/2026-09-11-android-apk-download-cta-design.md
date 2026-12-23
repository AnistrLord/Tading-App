# Android APK Download CTA

## Purpose

Make the just-built Android release APK (`globalfx_trading_app`'s
`app-arm64-v8a-release.apk`) downloadable from the trading-app website, with
a clear, prominent call-to-action on both desktop and mobile.

## Scope

**Ship the APK as a static asset**: copy
`/home/thinkpad/projects/globalfx_trading_app/build/app/outputs/flutter-apk/app-arm64-v8a-release.apk`
into this repo at `public/downloads/globalfx-trading.apk`. Next.js serves
`public/` at the site root, so it's reachable at
`/downloads/globalfx-trading.apk`.

**Header CTA** (`components/site-header.tsx`): add a "Download App" link,
styled like the existing `.account` gold CTA button, with a `Download` icon
(`lucide-react`, already the icon set used in this file). Placed after
`<ThemeToggle />` and before the `{loading ? null : user ? (...) : (...)}`
auth-state block, in both:
- the desktop `nav-actions` div (~line 167-194)
- the mobile `mobile-actions` div inside `mobile-drawer` (~line 225-251)

Placing it outside the auth conditional means it always renders regardless
of login state — downloading the app has nothing to do with being signed
in.

Markup (same in both locations, `mobile-actions` copy runs `onClick={() =>
setOpen(false)}` like its neighboring links, matching that block's existing
pattern):

```tsx
<a
  className="account"
  href="/downloads/globalfx-trading.apk"
  download
  title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
>
  <Download size={14} /> Download App
</a>
```

Add `Download` to the existing `lucide-react` import list at the top of
the file.

**Downloads section** (`app/page.tsx`, `id="downloads"` section, the
`platforms` array and its rendering `platform-card` markup, ~lines 80-115
and ~419-446):

- Change the Android entry's `badge` from `"Play Store"` to `"Direct APK"`
  (the current text is inaccurate — this is a sideloaded APK, not a Play
  Store listing).
- Add a real download link inside that specific platform card, styled like
  the existing `.gold-btn` CTA (used elsewhere on this page for "Explore
  Market"). Since only the Android card gets a functional link, this can't
  live in the shared `platforms.map(...)` render — add a conditional: only
  render the link when `item.title === "Android App"`.

```tsx
{item.title === "Android App" && (
  <a
    className="gold-btn"
    href="/downloads/globalfx-trading.apk"
    download
    title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
  >
    Download APK <ArrowUpRight size={16} />
  </a>
)}
```

(`ArrowUpRight` is already imported in `app/page.tsx` — used by the
"Explore Market" `.gold-btn` link.)

The iOS, Web Trader, Desktop App, Tablet, and API Access cards are
untouched — no builds exist for those, so nothing changes for them.

## Out of scope

- No changes to `globalfx_trading_app` (the Flutter project itself).
- No iOS build/download (no Mac available, per the earlier spec's
  constraint).
- No download analytics/tracking.
- No interstitial "how to install" page — a direct `download` link is
  sufficient; the `title` tooltip covers the one thing users might be
  confused by (the Android "unknown source" warning).
- No versioning scheme for the APK filename — a future rebuild simply
  overwrites `public/downloads/globalfx-trading.apk`.

## Testing

- `npm run build` (or `next build`) succeeds with no type errors.
- Visual check in the browser: header shows "Download App" on both desktop
  width and mobile hamburger drawer; clicking it downloads the APK.
- The Downloads section's Android card shows "Direct APK" badge and a
  working "Download APK" button; other platform cards are visually
  unchanged.
