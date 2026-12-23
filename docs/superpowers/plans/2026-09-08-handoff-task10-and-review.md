# Handoff prompt — finish Task 10 + final review

Copy everything below into your other IDE/assistant as the starting prompt.

---

I'm continuing work on a Next.js trading app (`trading-app`). A 10-task implementation plan is at `docs/superpowers/plans/2026-09-08-admin-user-app-fixes.md` (already committed to `main`). **Tasks 1-9 are complete, reviewed, and merged into `main`** (commits `521c667` through `7f39688`). Only **Task 10** and a final whole-branch sanity check remain.

## What's already done (Tasks 1-9, all on `main`)

1. Added blob (Buffer-in-Mongo) image fields to the User and PaymentRequest models.
2. Signup now actually persists Aadhaar front/back, PAN card, and a selfie as image blobs (previously the form silently dropped them).
3. Added `GET /api/admin/users/{id}/document/{field}` (admin-only) and `GET /api/user/photo` (self-serve) to stream those images.
4. Inactive Accounts admin page now lists suspended accounts too (not just pending), and renders the 4 signup document thumbnails.
5. Admin deposit/withdrawal Reject now opens a modal requiring a reason; the reason is shown to the user in their Deposit/Withdraw History as "Rejection reason: ...".
6. Deposit screenshot upload is now required in the user app, stored as a Mongo blob, and viewable in `/admin/deposits`.
7. Removed the floating "Trade {symbol}" button from the dashboard.
8. Exiting a trade now requires confirming in a modal first.
9. Fixed "profit shows 0" in Settings → Order History — it now computes live PnL for open orders instead of reading the DB's `pnl` field (which is only set when a trade closes).

**Known baseline noise — do not treat as regressions:** `npm run typecheck` has 1-2 pre-existing errors unrelated to this plan: `next.config.ts(51,3): 'eslint' does not exist in type 'NextConfig'` (always present), and occasionally `app/layout.tsx(58,50): Cannot find name 'LayoutProps'` (flaky, depends on whether `.next/dev` cache exists locally — ignore either way). Everything else should typecheck clean after Task 10.

## What's left: Task 10

**Goal:** Show the user's signup selfie as their profile photo on Settings → Profile, with an initials fallback for accounts that predate this feature (no selfie on file).

**File to modify:** `app/app/settings/profile/page.tsx` — replace it in full with:

```tsx
"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { SettingsSubpage } from "@/components/settings-subpage";
import { cn } from "@/lib/utils";

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="max-w-[60%] text-right text-sm font-bold">{value || "—"}</span>
    </div>
  );
}

function initials(name?: string) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

function ProfilePhoto({ fullName }: { fullName?: string }) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <div className="flex size-20 items-center justify-center rounded-full border border-border bg-muted text-xl font-bold text-muted-foreground">
        {initials(fullName)}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/api/user/photo"
      alt="Your profile photo"
      className="size-20 rounded-full border border-border object-cover"
      onError={() => setMissing(true)}
    />
  );
}

export default function ProfileSettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  if (!user) return null;

  return (
    <SettingsSubpage title="Profile" subtitle="Your Profile Details">
      <div className="mb-5 flex items-center gap-4">
        <ProfilePhoto fullName={user.fullName} />
        <div>
          <p className="text-base font-bold text-foreground">{user.fullName}</p>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card px-4">
        <Row label="Name" value={user.fullName} />
        <Row label="Email" value={user.email} />
        <Row label="Mobile" value={user.mobile} />
        <Row label="Gender" value={user.gender} />
        <Row label="Married / Unmarried" value={user.maritalStatus} />
        <Row label="Monthly income" value={user.monthlyIncome} />
        <Row label="Occupation" value={user.employmentType} />
        <Row label="Pays tax" value={user.taxPayer} />
        <Row label="Date of birth" value={user.dob} />
        <Row label="Address" value={user.address} />
        <Row label="PAN" value={user.pan} />
        <Row label="Aadhaar" value={user.aadhaar} />
        <Row label="Bank" value={user.bankName} />
        <Row label="Account" value={user.accountNumber} />
        <Row label="IFSC" value={user.ifsc} />
      </div>

      <p className="mt-6 mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Theme
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-bold",
            theme === "light"
              ? "border-[var(--gold-bright)] bg-[rgba(211,168,47,0.12)] text-foreground"
              : "border-border text-muted-foreground"
          )}
        >
          <Sun size={16} />
          Light
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-bold",
            theme === "dark"
              ? "border-[var(--gold-bright)] bg-[rgba(211,168,47,0.12)] text-foreground"
              : "border-border text-muted-foreground"
          )}
        >
          <Moon size={16} />
          Dark
        </button>
      </div>
    </SettingsSubpage>
  );
}
```

**Steps:**
1. Apply the file replacement above.
2. Run `npm run typecheck` — should be clean relative to the known baseline noise described above.
3. Manually verify: sign up a brand-new test account through the real `/app/signup` UI (with a real selfie photo) and confirm it renders as a round avatar on Settings → Profile. Then check an older account with no selfie on file and confirm the initials fallback renders instead of a broken image.
4. Commit: `git commit -m "Show the user's signup selfie as their profile photo"`.

## Guardrail — read before testing (learned the hard way this session)

**Never write a script containing a database connection string or credentials, and never perform a raw/direct database write to fabricate test data** — even using the project's local `.env`. If you need a test user with specific properties (e.g., one with a stored selfie), create it the legitimate way: through the actual app UI (`/app/signup`) or by POSTing a real multipart request to `/api/auth/register`. Read-only inspection via the app's own APIs is fine; direct DB writes outside the app are not. (During this session an implementer agent attempted exactly this — no harm resulted since nothing was committed or persisted, but don't repeat it.)

## After Task 10: final sanity pass

There's no automated test suite in this repo (no jest/vitest) — verification is `npm run typecheck` + manually exercising each feature in the browser against a real dev database. Before considering this plan fully done, spot-check the items below, which were flagged as verified-by-formula/code-review but not fully exercised live in the browser during this session:

- **Task 8 (confirm-exit dialog):** open a live position, click Exit, confirm the modal appears, Cancel leaves it open, Confirm Exit actually closes it.
- **Task 9 (PnL fix):** open a trade, wait a few seconds, check Settings → Order History shows a real non-zero colored PnL (not $0.00), and that the downloaded CSV's PnL column matches.
- **Deposit screenshot flow (Task 6):** as a user, try submitting a deposit without a screenshot (should be blocked), then with one; as an admin, confirm "View screenshot" in `/admin/deposits` shows the real uploaded image.
- **Inactive Accounts (Task 4):** suspend an account from `/admin`, confirm it now shows up in `/admin/inactive` with a "Suspended" badge and a document thumbnail section (thumbnails may show "Not uploaded" for accounts that signed up before Task 2 shipped — that's expected).
- **Reject-reason flow (Task 5):** reject a deposit and a withdrawal with a reason, confirm the user sees "Rejection reason: ..." in red in their history.

## Known deferred minor findings (not blocking, worth knowing about)

- `app/api/auth/register/route.ts`: a couple of small logic duplications (redundant size check, an inline projection literal duplicating an unexported constant in `lib/auth.ts`) — harmless, flagged for a future cleanup pass, not urgent.
- `app/admin/inactive/page.tsx`: the Pending/Suspended status badge is a binary check, not defensive against a hypothetical third status value — safe today since the API call is scoped to exactly those two statuses.
- `app/api/admin/payments/route.ts`: the admin payments list query has no field projection excluding `screenshotImage`, so full image buffers are pulled into server memory on every list load before being stripped from the JSON response. Works correctly, just not maximally efficient — worth a `.select('-screenshotImage')` follow-up as deposit volume grows.

If you want the full task-by-task review history (what each reviewer checked and found), it's in this repo's git-ignored scratch workspace at `.worktrees/admin-user-app-fixes/.superpowers/sdd/2026-09-08-admin-user-app-fixes/progress.md` — but that directory is local-only and won't exist if you're working from a fresh clone.
