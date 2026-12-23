# Android APK Download CTA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the built Android release APK downloadable from the
trading-app site, with a "Download App" CTA in the header (desktop nav +
mobile hamburger drawer) and a working download link on the existing
"Android App" platform card in the Downloads section.

**Architecture:** Static asset served from `public/downloads/`, referenced
by two plain `<a download>` links added to two existing client components.
No new components, no new dependencies, no backend changes.

**Tech Stack:** Next.js (App Router), React, existing `lucide-react` icon
set, existing `globals.css` classes (`.account`, `.gold-btn`) — no new CSS
needed.

## Global Constraints

- APK source file:
  `/home/thinkpad/projects/globalfx_trading_app/build/app/outputs/flutter-apk/app-arm64-v8a-release.apk`
- Destination in repo: `public/downloads/globalfx-trading.apk`
- Served URL: `/downloads/globalfx-trading.apk`
- Button label (both placements): `Download App` in the header; `Download APK` on the platform card (matches the plan's copy exactly — see Task 2 and Task 3)
- Tooltip text (both link locations, verbatim): `Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected.`
- Only the Android platform card in the Downloads section changes. iOS / Web Trader / Desktop App / Tablet / API Access cards are untouched — no builds exist for those.

---

### Task 1: Add the APK as a static asset

**Files:**
- Create: `public/downloads/globalfx-trading.apk`

**Interfaces:**
- Produces: a file reachable at `/downloads/globalfx-trading.apk` once the
  Next.js dev/prod server is running. Tasks 2 and 3 link to this exact
  path.

- [ ] **Step 1: Copy the built APK into the repo**

```bash
mkdir -p /home/thinkpad/code/code/trading-app/public/downloads
cp /home/thinkpad/projects/globalfx_trading_app/build/app/outputs/flutter-apk/app-arm64-v8a-release.apk \
   /home/thinkpad/code/code/trading-app/public/downloads/globalfx-trading.apk
```

- [ ] **Step 2: Verify it copied correctly**

```bash
ls -la /home/thinkpad/code/code/trading-app/public/downloads/globalfx-trading.apk
```
Expected: file exists, size ~14-15MB (matches the source APK's size).

- [ ] **Step 3: Commit**

```bash
git add public/downloads/globalfx-trading.apk
git commit -m "Add Android release APK as a downloadable static asset"
```

---

### Task 2: Add the "Download App" button to the site header

**Files:**
- Modify: `components/site-header.tsx`

**Interfaces:**
- Consumes: the static asset path from Task 1 (`/downloads/globalfx-trading.apk`).
- Produces: nothing consumed by later tasks — this is a self-contained UI addition.

- [ ] **Step 1: Add the `Download` icon to the existing lucide-react import**

Find (near the top of the file):
```tsx
import { ChevronDown, LayoutDashboard, LogOut, Menu, UserRound, X } from "lucide-react";
```
Replace with:
```tsx
import { ChevronDown, Download, LayoutDashboard, LogOut, Menu, UserRound, X } from "lucide-react";
```

- [ ] **Step 2: Add the desktop header button**

Find, inside the `<div className="nav-actions">` block:
```tsx
          <div className="nav-actions">
            <ThemeToggle />
            {loading ? null : user ? (
```
Replace with:
```tsx
          <div className="nav-actions">
            <ThemeToggle />
            <a
              className="account"
              href="/downloads/globalfx-trading.apk"
              download
              title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
            >
              <Download size={14} /> Download App
            </a>
            {loading ? null : user ? (
```

- [ ] **Step 3: Add the mobile drawer button**

Find, inside the `<div className="mobile-actions">` block:
```tsx
            <div className="mobile-actions">
              <ThemeToggle />
              {loading ? null : user ? (
```
Replace with:
```tsx
            <div className="mobile-actions">
              <ThemeToggle />
              <a
                className="account"
                href="/downloads/globalfx-trading.apk"
                download
                title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
                onClick={() => setOpen(false)}
              >
                <Download size={14} /> Download App
              </a>
              {loading ? null : user ? (
```

- [ ] **Step 4: Verify the file has no type errors**

```bash
cd /home/thinkpad/code/code/trading-app && npx tsc --noEmit
```
Expected: exits 0, no errors referencing `site-header.tsx`.

- [ ] **Step 5: Commit**

```bash
git add components/site-header.tsx
git commit -m "Add Download App button to header and mobile drawer"
```

---

### Task 3: Wire up the Android platform card in the Downloads section

**Files:**
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: the static asset path from Task 1 (`/downloads/globalfx-trading.apk`).
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Fix the inaccurate badge text**

Find, in the `platforms` array:
```tsx
  {
    icon: Smartphone,
    title: "Android App",
    text: "Material-fast execution, biometric unlock, and push alerts when your levels hit.",
    badge: "Play Store",
  },
```
Replace with:
```tsx
  {
    icon: Smartphone,
    title: "Android App",
    text: "Material-fast execution, biometric unlock, and push alerts when your levels hit.",
    badge: "Direct APK",
  },
```

- [ ] **Step 2: Add the download link to that card only**

Find, in the `platforms.map(...)` render (inside the `<article className="platform-card hover-lift">`):
```tsx
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </article>
```
Replace with:
```tsx
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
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
                  </article>
```

(`ArrowUpRight` is already imported at the top of `app/page.tsx` — it's
used by the "Explore Market" `.gold-btn` link earlier in the same file.)

- [ ] **Step 3: Verify no type errors**

```bash
cd /home/thinkpad/code/code/trading-app && npx tsc --noEmit
```
Expected: exits 0, no errors referencing `page.tsx`.

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx
git commit -m "Add working download link to the Android platform card"
```

---

### Task 4: Build and manually verify in the browser

**Files:**
- None created/modified — verification only.

**Interfaces:**
- Consumes: the changes from Tasks 1-3.

- [ ] **Step 1: Run a production build**

```bash
cd /home/thinkpad/code/code/trading-app && npm run build
```
Expected: exits 0, no build errors.

- [ ] **Step 2: Start the app and open it in the browser preview**

Use the project's dev server (via the `.claude/launch.json` preview
config, or `npm run dev` if none exists) and navigate to `/`.

- [ ] **Step 3: Verify the header button on desktop width**

Resize the preview to desktop width. Confirm a gold "Download App" button
with a download icon appears in the header next to the theme toggle and
Sign In/Open Account (or Account/Logout if logged in).

- [ ] **Step 4: Verify the header button on mobile width**

Resize the preview to mobile width, open the hamburger menu. Confirm the
same "Download App" button appears inside the drawer, near the theme
toggle.

- [ ] **Step 5: Verify the Downloads section card**

Scroll to (or navigate to) `/#downloads`. Confirm the "Android App" card
shows a "Direct APK" badge and a "Download APK" button. Confirm the
other cards (Web Trader, Desktop App, iOS App, Tablet Ready, API Access)
are unchanged.

- [ ] **Step 6: Verify the download actually works**

Click either "Download App" or "Download APK". Confirm the browser
downloads `globalfx-trading.apk` (check via
`read_network_requests` or the browser's download indicator) rather than
navigating away or 404ing.

---

### Task 5: Push to git

**Files:**
- None — this task pushes the commits made in Tasks 1-3.

- [ ] **Step 1: Confirm all three commits are present and the tree is clean**

```bash
cd /home/thinkpad/code/code/trading-app && git log --oneline -5 && git status
```
Expected: the three commits from Tasks 1, 2, 3 appear at the top of the
log; `git status` shows a clean tree (docs/spec/plan files from this
session may remain untracked — that's fine, they're not part of this
feature's commits).

- [ ] **Step 2: Push**

```bash
git push origin main
```
Expected: exits 0, `origin/main` now matches local `main`.
