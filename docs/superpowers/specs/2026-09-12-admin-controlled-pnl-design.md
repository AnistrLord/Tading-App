# Admin-Controlled Profit/Loss on Tickets

## Purpose

Let an admin set a target profit/loss amount for a user's open trading
position from the "Update ticket" dialog (`app/admin/trades/page.tsx`), so
the admin effectively controls what the user's position shows — while it
still looks and behaves exactly like a normal, real, live-fluctuating
position to the user. The user must have no way to tell the number has been
steered.

## Background: how PnL works today

For **open** orders, PnL is never read from the database. It is recomputed
on every render, in three separate places, all using the same formula:

```
mark = liveDisplayQuote(symbol, quote, tick).price   // last fetched quote + a client-side sine-wave "wiggle"
livePnlUsd = direction === "buy" ? (mark - entryPrice) * units : (entryPrice - mark) * units
pnl = usdToInr(livePnlUsd)                            // × INR_PER_USD (95.15)
```

- `components/live-order-card.tsx:58-60`
- `app/app/trading/page.tsx:68-75` (aggregated across all open orders for the dashboard stats)
- `app/app/settings/orders/page.tsx:26-32` (`pnlFor`, used for history/CSV export)

The DB's `Order.pnl` field (`lib/models.ts:35`, default `0`) is ignored for
open orders. It's written exactly once, when a position closes
(`app/api/trades/[id]/close/route.ts:39-56`), using the real server-side
price (`getLivePrice`, not the wiggly display price), and that same number
funds the wallet payout (`payout = trade.amount + pnl - closeFee`, line 61).
Once closed, every view just reads the frozen `order.pnl` directly.

The admin API (`PATCH /api/admin/trades/[id]`) already accepts a raw `pnl`
value and writes it straight to `trade.pnl`
(`app/api/admin/trades/[id]/route.ts:24-32, 80-92`), but the dialog has no
input for it, and even if it did, setting `pnl` on an **open** order has no
visible effect today — the client always overwrites it with the live
calculation above on the next render.

## Design

Add a new field, `pnlAdjustment` (₹, signed, default `0`), to `Order`. The
live formula becomes:

```
displayedPnl = closed ? order.pnl : liveComputedPnl + order.pnlAdjustment
```

The admin dialog's new "Profit / Loss (₹)" field is a **target amount**,
not a delta — the admin types the absolute number they want the user to
currently see (e.g. "+₹5,000"). The server converts that into the
adjustment needed to hit it, using the real live price at save time:

```
adjustment = targetPnl - liveComputedPnlAtSaveTime
```

Because `liveComputedPnl` keeps recalculating on every render off the real
market price feed (same wiggle, same volatility), `displayedPnl` keeps
moving exactly like a real position — it's just shifted by a constant the
admin chose. Nothing about the shape, frequency, or magnitude of the
fluctuation changes. No new field, flag, or label is ever sent to or
rendered by user-facing code — the client only ever receives one number,
already combined.

For a **closed** order, PnL is already frozen and read straight from
`order.pnl`, so the same dialog field sets `order.pnl` directly (no
adjustment involved) — this is the one case where the existing `pnl` field
in `PATCH` already does the right thing; only the UI input is new.

### 1. Schema — `lib/models.ts`

Add to `IOrder` (after line 35) and `OrderSchema` (after line 115):

```ts
pnlAdjustment?: number;
```
```ts
pnlAdjustment: { type: Number, default: 0 },
```

### 2. Admin list API — `app/api/admin/trades/route.ts`

In `GET` (lines 12-38), after fetching `trades`, compute each open order's
*current effective PnL* server-side so the dialog can prefill the input
with what the user actually sees right now (not a meaningless raw
adjustment delta):

- Collect the distinct symbols of all `status === "open"` trades.
- Batch-fetch prices with `getLivePrices(symbols)` (`lib/price-service.ts:66`,
  already used elsewhere for batched lookups) — one call, not one per
  trade.
- For each open trade, compute `livePnl` with the same formula as the close
  route, add `pnlAdjustment`, and attach it as a plain extra property
  (e.g. `currentPnl`) on the JSON response object for that trade. For
  closed trades, `currentPnl` is just `order.pnl`.
- If price lookup fails for a symbol, fall back to `pnlAdjustment` alone
  (i.e. treat live component as 0) rather than failing the whole list
  request.

### 3. Admin update API — `app/api/admin/trades/[id]/route.ts`

- Remove `"pnl"` from `NUMBER_FIELDS` (line 29) — it needs bespoke handling,
  not the generic passthrough.
- Add the block below anywhere after the `NUMBER_FIELDS` loop (lines
  80-92, which still handles `amount`, `entryPrice`, `units`, `closePrice`,
  `openFee`, `closeFee`) and before `await trade.save()` (line 114) — e.g.
  immediately after the loop. By that point `trade.status`,
  `trade.direction`, `trade.symbol`, `trade.entryPrice`, and `trade.units`
  already reflect any other edits from the same request, so the live PnL
  computed below is based on the post-edit values, not the stale ones:

```ts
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
```

  Requires importing `getLivePrice` from `@/lib/price-service` and
  `usdToInr` from `@/lib/fund` into this route (both already used
  identically in `app/api/trades/[id]/close/route.ts`).
- If `body.status` flips an order to `"closed"` in the same request as a
  `pnl` value, the `trade.status` assignment already happens earlier in the
  handler (lines 73-78), so the branch above correctly takes the "closed"
  path and sets `trade.pnl` directly, exactly as if the admin had
  hand-closed it with a chosen number. (Note: unlike
  `/api/trades/[id]/close`, this does **not** trigger a wallet payout — that
  is existing behavior for this route and is out of scope here.)

### 4. Admin dialog — `app/admin/trades/page.tsx`

- `AdminTrade` (lines 21-40): add `currentPnl?: number` (from the API
  response in step 2) and `pnlAdjustment?: number`.
- `TradeForm` (lines 49-63): the `pnl: string` field already exists and is
  already threaded through `submitEdit`; it's just never shown in the
  dialog today. No type change needed — only the prefill logic and the new
  visible input below.
- `tradeToForm` (lines 106-122): prefill `pnl` from `trade.currentPnl ??
  trade.pnl ?? 0` instead of the raw `trade.pnl` — so the field shows what
  the user currently sees.
- Add a new labeled number input in the dialog, right after the "Price (₹)"
  field (after line 553), following the exact pattern of the existing
  inputs:

```tsx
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
```

- `submitEdit` (lines 244-304): `pnl` is already included in the numeric
  validation list (line 254) and the submitted body (line 282,
  `pnl: form.pnl === "" ? 0 : Number(form.pnl)`) — no changes needed there
  beyond what already exists, since the field was already wired end-to-end,
  just not visible.

### 5. Close route — `app/api/trades/[id]/close/route.ts`

Fold `pnlAdjustment` into the frozen payout so the admin's control has a
real financial effect, not just a cosmetic one:

```ts
const pnl = usdToInr(pnlUsd) + (trade.pnlAdjustment ?? 0);
```

(replacing the current `const pnl = usdToInr(pnlUsd);` at line 48). Leave
`pnlAdjustment` on the document afterward as a harmless historical trace —
closed orders never read it again (`displayedPnl` for closed orders is just
`order.pnl`).

### 6. Client display formulas (3 files)

Add `order.pnlAdjustment ?? 0` into the existing open-order PnL math. The
shared `BookOrder` type lives in `components/live-order-card.tsx:13-25`;
adding `pnlAdjustment?: number` there covers all three consumers, since
`app/app/trading/page.tsx` and `app/app/settings/orders/page.tsx` both
import `BookOrder` from that file.

- `components/live-order-card.tsx:60`:
  `usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0)`
- `app/app/trading/page.tsx:72`:
  `usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0)`
- `app/app/settings/orders/page.tsx:31`:
  `usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0)`

`/api/trades/route.ts` (`GET`, line 19-21) already returns raw `Order`
documents, so `pnlAdjustment` reaches the client automatically once it
exists on the schema — no change needed there.

## Out of scope

- No retroactive wallet adjustment when an admin edits the `pnl` of an
  **already-closed** order — that's existing behavior for this route (the
  admin PATCH never touches the wallet), just now reachable through a
  visible field instead of only the raw API.
- No audit log of admin PnL edits — not requested.
- No change to how `status` toggling behaves when done without a `pnl`
  value in the same request (existing behavior: flipping status via this
  route does not itself trigger a payout; only `/api/trades/[id]/close`
  does).
- No UI indication anywhere (admin or user side) that a position has been
  adjusted — by design, per the requirement that this be indistinguishable
  from a real position.

## Testing

- `npm run build` (or `next build`) succeeds with no type errors.
- Manual: as admin, open "Update ticket" for an open position, confirm the
  "Profit / Loss (₹)" field prefills with the same number currently shown
  to the user for that position. Change it to a new target, save, then
  reload the user-facing trading page/order card and confirm the position
  now shows a PnL that starts at the new target and continues to fluctuate
  with the market on subsequent refreshes (same as any unmodified
  position).
- Manual: close that same position from the user side and confirm the
  final frozen `pnl` (and wallet payout) reflects the adjustment that was
  in effect at close time.
- Manual: as admin, edit the "Profit / Loss (₹)" field on an already
  **closed** ticket and confirm the change is reflected immediately in the
  user's order history (direct `pnl` write, no live math involved).
