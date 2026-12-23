# Admin-Controlled Profit/Loss Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an admin set a target profit/loss on a ticket from the
"Update ticket" dialog; for open tickets the target is stored as a
`pnlAdjustment` that gets added to the existing live-PnL formula
everywhere it's computed, so the user always sees a normally-fluctuating,
market-driven number that happens to be steered toward the admin's target.

**Architecture:** One new Mongoose field (`Order.pnlAdjustment`, ₹, signed,
default 0). Admin's PATCH route converts an absolute target PnL into that
stored delta using the real live price at save time; the three client-side
live-PnL formulas and the close-route payout all add the same delta on top
of their existing math. No new files, no new dependencies.

**Tech Stack:** Next.js (App Router) API routes, Mongoose, React client
components — all pre-existing patterns in this repo.

## Global Constraints

- This repo has **no automated test runner** (no Jest/Vitest/ts-node —
  confirmed via `package.json` and `node_modules/.bin`). Per-task
  verification is `npx tsc --noEmit` (must show new errors before a fix and
  no errors after, where applicable) plus manual checks via `curl`/the
  browser preview — matching the pattern used in every other plan in
  `docs/superpowers/plans/`.
- Money fields throughout this codebase are ₹ (INR); `usdToInr`
  (`lib/fund.ts`, × `INR_PER_USD` = 95.15) converts from the USD math used
  internally for price differences.
- The admin dialog's PnL input is a **target absolute amount**, never a
  delta — the admin types "what the user should currently see."
- Nothing about this feature may be visible to the end user as an
  "adjustment," "override," or similar — the client only ever receives one
  already-combined `pnl` number, exactly as today.
- Closed orders continue to use `order.pnl` directly (no adjustment
  involved) — only open orders use `pnlAdjustment`.

---

### Task 1: Add `pnlAdjustment` to the `Order` schema

**Files:**
- Modify: `lib/models.ts:27-41` (interface), `lib/models.ts:107-121` (schema)

**Interfaces:**
- Produces: `IOrder.pnlAdjustment?: number` and the Mongoose field
  `pnlAdjustment: { type: Number, default: 0 }`. Every later task reads or
  writes `order.pnlAdjustment` / `trade.pnlAdjustment` assuming this exists
  and defaults to `0` for pre-existing documents.

- [ ] **Step 1: Add the field to the `IOrder` interface**

In `lib/models.ts`, change:

```ts
  closePrice?: number;
  pnl?: number;
  status: "open" | "closed";
```

to:

```ts
  closePrice?: number;
  pnl?: number;
  pnlAdjustment?: number;
  status: "open" | "closed";
```

- [ ] **Step 2: Add the field to `OrderSchema`**

In `lib/models.ts`, change:

```ts
  closePrice: { type: Number },
  pnl: { type: Number, default: 0 },
  status: { type: String, enum: ["open", "closed"], default: "open" },
```

to:

```ts
  closePrice: { type: Number },
  pnl: { type: Number, default: 0 },
  pnlAdjustment: { type: Number, default: 0 },
  status: { type: String, enum: ["open", "closed"], default: "open" },
```

- [ ] **Step 3: Verify with typecheck**

Run: `npx tsc --noEmit`
Expected: no new errors (this is an additive, optional field — nothing
should break yet).

- [ ] **Step 4: Commit**

```bash
git add lib/models.ts
git commit -m "Add pnlAdjustment field to Order schema"
```

---

### Task 2: Fold `pnlAdjustment` into the close-route payout

**Files:**
- Modify: `app/api/trades/[id]/close/route.ts:39-48`

**Interfaces:**
- Consumes: `IOrder.pnlAdjustment` (Task 1).
- Produces: the frozen `trade.pnl` written at close time (and the wallet
  payout derived from it) now includes any adjustment that was in effect
  at the moment of closing. Nothing downstream depends on new symbols —
  this only changes a computed value.

- [ ] **Step 1: Fold the adjustment into the computed `pnl`**

In `app/api/trades/[id]/close/route.ts`, change:

```ts
  let pnlUsd = 0;
  if (trade.direction === "buy") {
    pnlUsd = (closePrice - trade.entryPrice) * trade.units;
  } else {
    pnlUsd = (trade.entryPrice - closePrice) * trade.units;
  }
  const pnl = usdToInr(pnlUsd);
```

to:

```ts
  let pnlUsd = 0;
  if (trade.direction === "buy") {
    pnlUsd = (closePrice - trade.entryPrice) * trade.units;
  } else {
    pnlUsd = (trade.entryPrice - closePrice) * trade.units;
  }
  const pnl = usdToInr(pnlUsd) + (trade.pnlAdjustment ?? 0);
```

- [ ] **Step 2: Verify with typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual verification**

This requires an open order with a non-zero `pnlAdjustment`, which the
admin PATCH route doesn't support setting until Task 4. Defer functional
verification of this exact path to Task 7 (end-to-end check); for now,
confirm the file compiles and the diff is exactly the one-line change
above (`git diff app/api/trades/[id]/close/route.ts`).

- [ ] **Step 4: Commit**

```bash
git add app/api/trades/[id]/close/route.ts
git commit -m "Include admin pnlAdjustment in close-time PnL and payout"
```

---

### Task 3: Apply `pnlAdjustment` in the three client-side live-PnL formulas

**Files:**
- Modify: `components/live-order-card.tsx:13-25` (type), `components/live-order-card.tsx:60`
- Modify: `app/app/trading/page.tsx:72`
- Modify: `app/app/settings/orders/page.tsx:31`

**Interfaces:**
- Consumes: `IOrder.pnlAdjustment` (Task 1), reaching the client because
  `/api/trades` (`app/api/trades/route.ts:19-23`) already returns raw
  `Order` documents.
- Produces: `BookOrder.pnlAdjustment?: number` on the shared type in
  `components/live-order-card.tsx`. `app/app/trading/page.tsx` and
  `app/app/settings/orders/page.tsx` both `import { BookOrder } from
  "@/components/live-order-card"`, so this one type change covers all
  three files — no per-file type edits needed beyond the formula lines
  below.

- [ ] **Step 1: Add the field to the shared `BookOrder` type**

In `components/live-order-card.tsx`, change:

```ts
export type BookOrder = {
  _id: string;
  symbol: string;
  direction: "buy" | "sell";
  amount: number;
  entryPrice: number;
  units: number;
  closePrice?: number;
  pnl?: number;
  status: "open" | "closed";
  createdAt?: string;
  closedAt?: string;
};
```

to:

```ts
export type BookOrder = {
  _id: string;
  symbol: string;
  direction: "buy" | "sell";
  amount: number;
  entryPrice: number;
  units: number;
  closePrice?: number;
  pnl?: number;
  pnlAdjustment?: number;
  status: "open" | "closed";
  createdAt?: string;
  closedAt?: string;
};
```

- [ ] **Step 2: Apply the adjustment in `live-order-card.tsx`'s own PnL line**

In `components/live-order-card.tsx`, change:

```ts
  const pnl = closed && typeof order.pnl === "number" ? order.pnl : usdToInr(livePnlUsd);
```

to:

```ts
  const pnl =
    closed && typeof order.pnl === "number"
      ? order.pnl
      : usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0);
```

- [ ] **Step 3: Apply the adjustment in the trading dashboard's aggregate stats**

In `app/app/trading/page.tsx`, change:

```ts
      const livePnl = usdToInr(livePnlUsd);
```

to:

```ts
      const livePnl = usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0);
```

- [ ] **Step 4: Apply the adjustment in the order-history/CSV page**

In `app/app/settings/orders/page.tsx`, change:

```ts
    return usdToInr(livePnlUsd);
  };
```

to:

```ts
    return usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0);
  };
```

- [ ] **Step 5: Verify with typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Manual regression check**

Start the dev server (`npm run dev` or the existing Browser-preview
`launch.json` config) and open `/app/trading` while logged in as a
regular user with at least one open position. Confirm the PnL shown is
unchanged from before this task (since `pnlAdjustment` defaults to `0` for
every existing order, `+ (order.pnlAdjustment ?? 0)` is a no-op right now)
— this confirms the new term didn't break the existing display.

- [ ] **Step 7: Commit**

```bash
git add components/live-order-card.tsx app/app/trading/page.tsx app/app/settings/orders/page.tsx
git commit -m "Apply pnlAdjustment in client-side live PnL calculations"
```

---

### Task 4: Admin PATCH route — convert a target PnL into `pnlAdjustment`

**Files:**
- Modify: `app/api/admin/trades/[id]/route.ts:1-32` (imports, `NUMBER_FIELDS`)
- Modify: `app/api/admin/trades/[id]/route.ts:80-113` (handler body)

**Interfaces:**
- Consumes: `IOrder.pnlAdjustment` (Task 1), `getLivePrice(symbol):
  Promise<number>` (`lib/price-service.ts:60`), `usdToInr(amountUsd):
  number` (`lib/fund.ts`).
- Produces: `PATCH /api/admin/trades/[id]` now accepts `body.pnl` (already
  in `TradeEditBody`, unchanged) and, depending on the trade's status after
  any other edits in the same request, either sets `trade.pnl` directly
  (closed) or computes and sets `trade.pnlAdjustment` (open). Task 6 (the
  dialog) relies on this exact behavior when it submits `pnl` as a target
  amount.

- [ ] **Step 1: Add the needed imports**

In `app/api/admin/trades/[id]/route.ts`, change:

```ts
import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { Order } from "@/lib/models";
import { getOrCreateWallet } from "@/lib/wallet";
```

to:

```ts
import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { Order } from "@/lib/models";
import { getOrCreateWallet } from "@/lib/wallet";
import { getLivePrice } from "@/lib/price-service";
import { usdToInr } from "@/lib/fund";
```

- [ ] **Step 2: Remove `pnl` from the generic `NUMBER_FIELDS` passthrough**

`pnl` needs bespoke handling (it means different things for open vs.
closed trades), not a raw passthrough. Change:

```ts
const NUMBER_FIELDS = [
  "amount",
  "entryPrice",
  "units",
  "closePrice",
  "pnl",
  "openFee",
  "closeFee",
] as const;
```

to:

```ts
const NUMBER_FIELDS = [
  "amount",
  "entryPrice",
  "units",
  "closePrice",
  "openFee",
  "closeFee",
] as const;
```

- [ ] **Step 3: Verify typecheck shows no error from the removal**

Run: `npx tsc --noEmit`
Expected: no errors — `NUMBER_FIELDS` no longer processes `pnl`, but
nothing else references it yet, so `body.pnl` is currently accepted and
silently ignored. Step 4 fixes that.

- [ ] **Step 4: Add bespoke `pnl` handling after the `NUMBER_FIELDS` loop**

In `app/api/admin/trades/[id]/route.ts`, find:

```ts
  for (const field of NUMBER_FIELDS) {
    const value = body[field];
    if (value === undefined) continue;
    if (value === null) {
      trade.set(field, undefined);
      continue;
    }
    const num = Number(value);
    if (isNaN(num)) {
      return NextResponse.json({ error: `${field} must be a number` }, { status: 400 });
    }
    trade.set(field, num);
  }

  if (body.createdAt !== undefined) {
```

and insert a new block between the loop and the `createdAt` check, so it
reads:

```ts
  for (const field of NUMBER_FIELDS) {
    const value = body[field];
    if (value === undefined) continue;
    if (value === null) {
      trade.set(field, undefined);
      continue;
    }
    const num = Number(value);
    if (isNaN(num)) {
      return NextResponse.json({ error: `${field} must be a number` }, { status: 400 });
    }
    trade.set(field, num);
  }

  if (body.pnl !== undefined) {
    const targetPnl = Number(body.pnl);
    if (isNaN(targetPnl)) {
      return NextResponse.json({ error: "pnl must be a number" }, { status: 400 });
    }
    if (trade.status === "closed") {
      trade.pnl = targetPnl;
    } else {
      const livePrice = await getLivePrice(trade.symbol);
      const liveUsd =
        trade.direction === "buy"
          ? (livePrice - trade.entryPrice) * trade.units
          : (trade.entryPrice - livePrice) * trade.units;
      trade.pnlAdjustment = targetPnl - usdToInr(liveUsd);
    }
  }

  if (body.createdAt !== undefined) {
```

This runs after `trade.status`, `trade.direction`, `trade.symbol`,
`trade.entryPrice`, and `trade.units` have already been updated earlier in
the same handler (the `status`/`direction`/`symbol` assignments above the
`NUMBER_FIELDS` loop, and `entryPrice`/`units` inside it), so the live PnL
computed here reflects any other edits submitted in the same request.

- [ ] **Step 5: Verify with typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Manual verification with curl**

This route requires an admin session cookie, which curl can't easily
obtain standalone. Log in as admin in the browser preview first, then use
the browser's dev tools / JS console (via the `javascript_tool`) to issue
an authenticated `fetch` from the already-logged-in page, e.g. after
navigating to `/admin/trades`:

```js
fetch('/api/admin/trades', { credentials: 'same-origin' })
  .then(r => r.json())
  .then(d => console.log(d.trades.find(t => t.status === 'open')))
```

Note the `_id` of an open trade, then:

```js
fetch(`/api/admin/trades/<id>`, {
  method: 'PATCH',
  credentials: 'same-origin',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ pnl: 5000 }),
}).then(r => r.json()).then(console.log)
```

Expected: response `trade.pnlAdjustment` is set (a nonzero number), and
`trade.pnl` is unchanged (still whatever it defaulted to, since this trade
is open). Re-fetch `/api/admin/trades` and confirm the same trade's
`pnlAdjustment` persisted.

- [ ] **Step 7: Commit**

```bash
git add app/api/admin/trades/[id]/route.ts
git commit -m "Convert admin-submitted target PnL into a stored adjustment"
```

---

### Task 5: Admin GET route — compute each open trade's current effective PnL

**Files:**
- Modify: `app/api/admin/trades/route.ts:1-38`

**Interfaces:**
- Consumes: `getLivePrices(symbols: string[]): Promise<Record<string,
  number>>` (`lib/price-service.ts:66`, keys are normalized symbols —
  uppercase, non-letters stripped), `IOrder.pnlAdjustment` (Task 1).
- Produces: each object in the `trades` array of the `GET
  /api/admin/trades` JSON response gains a `currentPnl: number` field —
  for open trades, the live PnL (same formula as the close route) plus
  `pnlAdjustment`; for closed trades, `order.pnl ?? 0`. Task 6 (the dialog)
  reads `trade.currentPnl` to prefill the PnL input.

- [ ] **Step 1: Import `getLivePrices`**

In `app/api/admin/trades/route.ts`, change:

```ts
import { getLivePrice } from "@/lib/price-service";
```

to:

```ts
import { getLivePrice, getLivePrices } from "@/lib/price-service";
```

(`getLivePrice` stays — it's still used by this file's `POST` handler at
line 90.)

- [ ] **Step 2: Compute `currentPnl` per trade in `GET`**

In `app/api/admin/trades/route.ts`, change:

```ts
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();

  const trades = await Order.find({})
    .sort({ createdAt: -1 })
    .populate("userId", "fullName email")
    .exec();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const totalTrades = trades.length;
  const tradesToday = trades.filter((t) => new Date(t.createdAt) >= todayStart).length;
  const activeUsers = await Order.distinct("userId").exec();

  return NextResponse.json({
    trades,
    stats: {
      totalTrades,
      tradesToday,
      activeUsers: activeUsers.length,
    },
  });
}
```

to:

```ts
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();

  const trades = await Order.find({})
    .sort({ createdAt: -1 })
    .populate("userId", "fullName email")
    .exec();

  const openSymbols = [...new Set(trades.filter((t) => t.status === "open").map((t) => t.symbol))];
  const livePrices = openSymbols.length > 0 ? await getLivePrices(openSymbols) : {};

  const tradesWithPnl = trades.map((t) => {
    const obj = t.toObject();
    if (t.status !== "open") {
      return { ...obj, currentPnl: t.pnl ?? 0 };
    }
    const key = t.symbol.toUpperCase().replace(/[^A-Z]/g, "");
    const livePrice = livePrices[key];
    if (!livePrice || livePrice <= 0) {
      return { ...obj, currentPnl: t.pnlAdjustment ?? 0 };
    }
    const liveUsd =
      t.direction === "buy"
        ? (livePrice - t.entryPrice) * t.units
        : (t.entryPrice - livePrice) * t.units;
    return { ...obj, currentPnl: usdToInr(liveUsd) + (t.pnlAdjustment ?? 0) };
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const totalTrades = trades.length;
  const tradesToday = trades.filter((t) => new Date(t.createdAt) >= todayStart).length;
  const activeUsers = await Order.distinct("userId").exec();

  return NextResponse.json({
    trades: tradesWithPnl,
    stats: {
      totalTrades,
      tradesToday,
      activeUsers: activeUsers.length,
    },
  });
}
```

- [ ] **Step 3: Add the `usdToInr` import needed by the new code**

Check the top of the file — `usdToInr` is already imported (`import {
formatUsdFromInr, usdToInr } from "@/lib/fund";`), so no import change is
needed here.

- [ ] **Step 4: Verify with typecheck**

Run: `npx tsc --noEmit`
Expected: no errors. If TypeScript complains about the shape of `{
...obj, currentPnl }` inside `.map`, it means `t.toObject()`'s inferred
type isn't spreadable as expected — in that case, annotate the map
callback's return as `Record<string, unknown>` rather than adding `any`.

- [ ] **Step 5: Manual verification with curl/browser console**

With the dev server running and logged in as admin (same approach as Task
4 Step 6), from `/admin/trades`:

```js
fetch('/api/admin/trades', { credentials: 'same-origin' })
  .then(r => r.json())
  .then(d => console.log(d.trades.map(t => ({ id: t._id, status: t.status, currentPnl: t.currentPnl }))))
```

Expected: every trade object has a numeric `currentPnl`; for the open
trade you adjusted in Task 4, `currentPnl` should be close to the `5000`
target you set (it'll drift slightly since the market price moves between
requests).

- [ ] **Step 6: Commit**

```bash
git add app/api/admin/trades/route.ts
git commit -m "Compute each open trade's live effective PnL in the admin list API"
```

---

### Task 6: Admin dialog — visible "Profit / Loss (₹)" input

**Files:**
- Modify: `app/admin/trades/page.tsx:21-40` (`AdminTrade` type)
- Modify: `app/admin/trades/page.tsx:106-122` (`tradeToForm`)
- Modify: `app/admin/trades/page.tsx:544-563` (dialog inputs)

**Interfaces:**
- Consumes: `trade.currentPnl` / `trade.pnlAdjustment` from `GET
  /api/admin/trades` (Task 5); `PATCH /api/admin/trades/[id]` accepting
  `{ pnl: number }` as a target amount (Task 4).
- Produces: no new exports — this is the final, user-visible piece of the
  feature. `submitEdit`'s body (`app/admin/trades/page.tsx:272-285`)
  already includes `pnl: form.pnl === "" ? 0 : Number(form.pnl)` — no
  change needed there.

- [ ] **Step 1: Add `currentPnl` and `pnlAdjustment` to the `AdminTrade` type**

In `app/admin/trades/page.tsx`, change:

```ts
interface AdminTrade {
  _id: string;
  symbol: string;
  direction: "buy" | "sell";
  amount: number;
  entryPrice: number;
  units: number;
  closePrice?: number;
  pnl?: number;
  status: "open" | "closed";
  createdAt: string;
  closedAt?: string;
  openFee?: number;
  closeFee?: number;
  userId?: {
    _id: string;
    fullName: string;
    email: string;
  };
}
```

to:

```ts
interface AdminTrade {
  _id: string;
  symbol: string;
  direction: "buy" | "sell";
  amount: number;
  entryPrice: number;
  units: number;
  closePrice?: number;
  pnl?: number;
  pnlAdjustment?: number;
  currentPnl?: number;
  status: "open" | "closed";
  createdAt: string;
  closedAt?: string;
  openFee?: number;
  closeFee?: number;
  userId?: {
    _id: string;
    fullName: string;
    email: string;
  };
}
```

- [ ] **Step 2: Prefill the form's `pnl` from `currentPnl`**

In `app/admin/trades/page.tsx`, change:

```ts
    closePrice: trade.closePrice !== undefined ? String(trade.closePrice) : "",
    pnl: trade.pnl !== undefined ? String(trade.pnl) : "",
```

to:

```ts
    closePrice: trade.closePrice !== undefined ? String(trade.closePrice) : "",
    pnl: String(trade.currentPnl ?? trade.pnl ?? 0),
```

- [ ] **Step 3: Add the visible "Profit / Loss (₹)" input to the dialog**

In `app/admin/trades/page.tsx`, change:

```tsx
              <label className={labelClass}>
                Price (₹)
                <input
                  type="number"
                  step="0.00001"
                  value={form.entryPrice}
                  onChange={(e) => updateForm({ entryPrice: e.target.value })}
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                Date
```

to:

```tsx
              <label className={labelClass}>
                Price (₹)
                <input
                  type="number"
                  step="0.00001"
                  value={form.entryPrice}
                  onChange={(e) => updateForm({ entryPrice: e.target.value })}
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                Profit / Loss (₹)
                <input
                  type="number"
                  step="0.01"
                  value={form.pnl}
                  onChange={(e) => updateForm({ pnl: e.target.value })}
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                Date
```

- [ ] **Step 4: Verify with typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Manual browser verification**

With the dev server running, log in as admin, go to `/admin/trades`,
click "Update" on an open ticket. Confirm:
- The new "Profit / Loss (₹)" field appears between "Price (₹)" and
  "Date", prefilled with a number close to what that ticket currently
  shows the user (cross-check against `/app/trading` in another
  session/tab logged in as that ticket's user, if convenient).
- Changing the value and clicking "Save changes" succeeds with no error.

- [ ] **Step 6: Commit**

```bash
git add app/admin/trades/page.tsx
git commit -m "Show a Profit/Loss input in the admin update-ticket dialog"
```

---

### Task 7: End-to-end verification

**Files:** none (verification only)

**Interfaces:** none — this task exercises Tasks 1-6 together.

- [ ] **Step 1: Full flow — open position**

Using the browser preview:
1. Log in as a regular test user, open a new position from `/app/trading`
   (or use an existing open one), and note its current displayed PnL.
2. In another tab, log in as admin, go to `/admin/trades`, find that same
   ticket, open "Update ticket," and set "Profit / Loss (₹)" to a specific
   target (e.g. current value + ₹2,000). Save.
3. Back in the user tab, reload `/app/trading` (or wait for its 4s poll).
   Confirm the position's PnL is now at (approximately) the new target.
4. Wait ~10-15 seconds and reload again. Confirm the number has moved from
   the target (up or down, following the market's live wiggle) rather than
   staying frozen — this confirms it's still using the live formula, not a
   static override.

- [ ] **Step 2: Full flow — close and payout**

1. With the same adjusted position still open, note the wallet balance
   from `/app/settings` or wherever balance is shown.
2. Close the position from the user side (the "Exit" button on the
   position card).
3. Confirm the position now shows as closed with a frozen PnL, and that
   the wallet balance changed by `amount + pnl - closeFee`, where `pnl`
   includes the admin's adjustment (i.e., matches what was displayed just
   before closing, not what it would have been without the admin's
   change).

- [ ] **Step 3: Full flow — edit a closed ticket's PnL directly**

1. As admin, open "Update ticket" for a different, already-closed ticket.
2. Confirm the "Profit / Loss (₹)" field prefills with that ticket's
   frozen PnL.
3. Change it to a new number and save.
4. As that ticket's user, reload the order history page
   (`/app/settings/orders`) and confirm the new number appears immediately
   (no live math involved for closed tickets).

- [ ] **Step 4: Run the full build**

Run: `npm run build`
Expected: builds successfully with no type or lint errors across all
changed files.
