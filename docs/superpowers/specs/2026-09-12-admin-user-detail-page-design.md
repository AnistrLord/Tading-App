# Admin User Detail / Edit Page

## Problem

The admin dashboard (`app/admin/page.tsx`) lists all client accounts in a table, but clicking a row does nothing — admins can only trigger "New Trade", "Deposit", or "Suspend" modals per row. There is no page showing a single client's full profile (KYC, bank details, wallet, documents), and no way to edit those details after signup. Admins need to review and correct client data (e.g. fix a typo'd bank account number, update KYC docs, adjust wallet balance) without going through the database directly.

## Goals

- Clicking a client row on the admin dashboard opens a dedicated page for that client.
- The page shows all data captured at signup (profile, KYC, bank details) plus wallet balance and a new per-client margin limit.
- The admin can edit every field on the page and save.

## Non-goals

- Enforcing `marginLimit` in trade-sizing/leverage logic — this spec only adds the field and lets admins set it. Wiring it into trade placement is a future task.
- Changing the existing audited Deposit/Withdrawal request flow — this page adds a *separate*, direct wallet-balance overwrite for admin convenience; it does not replace or touch `PaymentRequest` records.
- Password recovery/reset flows for end users — this only covers admin-initiated password resets from this page.

## Data model change

Add one new optional field to `UserDoc` (`lib/auth.ts:10-39`):

```ts
marginLimit?: number;
```

No other schema changes are needed — every other field on the page (`email`, `mobile`, `fullName`, `gender`, `dob`, `address`, `aadhaar`, `pan`, `bankName`, `accountNumber`, `ifsc`, `status`, and the four KYC image/mime pairs) already exists on `UserDoc`. Wallet balance is read from/written to the existing `Wallet` collection (`lib/models.ts`), keyed by `userId`.

## Routing & entry point

- New page: `app/admin/users/[id]/page.tsx`.
- In `app/admin/page.tsx`, each account `<tr>` (~line 447) gets an `onClick` that navigates to `/admin/users/{acc._id}`. The three existing action buttons ("New Trade", "Deposit", "Suspend/Reactivate") call `event.stopPropagation()` so they keep working without also triggering navigation.
- The detail page has a Back button that calls `router.back()`.

## API endpoints

All three routes require `requireAdmin` (existing pattern).

### `GET /api/admin/users/[id]` (new handler, existing file `app/api/admin/users/[id]/route.ts`)

Returns:
```ts
{
  user: SafeUser,          // sanitizeUser() output, includes marginLimit
  walletBalance: number,   // from Wallet collection, 0 if none exists
  documents: {
    aadhaarFront: boolean,
    aadhaarBack: boolean,
    panCard: boolean,
    selfie: boolean,
  }
}
```
The `documents` flags tell the page which thumbnails to fetch via the existing `GET /api/admin/users/[id]/document/[field]` route (unchanged).

### `PATCH /api/admin/users/[id]` (extends existing handler)

Existing behavior (status-only update) is preserved. Body becomes a partial object accepting any of:

```ts
{
  email?: string; mobile?: string; fullName?: string; gender?: string;
  dob?: string; address?: string; aadhaar?: string; pan?: string;
  bankName?: string; accountNumber?: string; ifsc?: string;
  status?: UserStatus; marginLimit?: number;
  password?: string;       // plaintext; hashed server-side before save; omit/blank = unchanged
  walletBalance?: number;  // written to Wallet collection, not UserDoc
}
```

Validation:
- `status`, if present, must be one of the existing `ALLOWED` values (unchanged check).
- `email`, if present and changed, is checked for uniqueness against other users; 409 on conflict.
- `password`, if present and non-empty, is hashed (existing hashing utility) before writing to `passwordHash`.
- `walletBalance`, if present, upserts the `Wallet` document's `balance` field directly (no `PaymentRequest` record created).
- All other fields are written as-is if present in the body.

Returns the updated `SafeUser` (same shape as `GET`, including refreshed `walletBalance`).

### `PUT /api/admin/users/[id]/document/[field]` (new handler, existing file)

Accepts `multipart/form-data` with a single `file` field. Reuses the existing `FIELD_MAP` (`aadhaarFront`, `aadhaarBack`, `panCard`, `selfie`) to know which `*Image`/`*MimeType` pair to write. Validates the upload is an image (mime type check) and under a reasonable size limit (5MB). Returns `{ ok: true }` on success. The existing `GET` handler on this route is unchanged.

## Page UI

Client component, five sections top to bottom (matches the provided screenshots):

1. **Account Details** — Email*, Mobile*, Password (blank input, placeholder "Leave blank to keep current password"), Status (dropdown: pending/active/rejected/suspended).
2. **Wallet / Margin** — Wallet Balance ₹ (number input, direct overwrite), Margin Limit ₹ (number input, new field).
3. **Profile / KYC** — Full Name*, Gender (dropdown), DOB, Aadhaar Number, PAN Number (plain text, no masking), Address (textarea).
4. **Bank Details** — Bank Name, Account Number, IFSC Code.
5. **KYC Documents** — Aadhaar Front, Aadhaar Back, PAN Card, Selfie Photo. Each shows a thumbnail of the current image (via the document GET route) if `documents.<field>` is true, else a placeholder, with a "Replace" file picker below it.

Bottom actions: **Update Client** and **Back**.

### Save behavior

`Update Client` triggers, in order:
1. One `PATCH` call with every changed text/number/dropdown field (including `walletBalance` if changed and `password` if the field is non-empty).
2. For each KYC field where a new file was picked, one `PUT` call to the document route (these can run in parallel with each other, after the PATCH succeeds).
3. On success: show an inline success message, refresh the page's data from the values just saved (no navigation away). On failure: show the error inline near the top of the form; already-successful document uploads are not rolled back (each field's replace is independent).

### Loading & error states

- Initial load: skeleton/spinner while `GET` resolves; 404 → "Client not found" message with a Back button.
- Field-level validation errors (e.g. duplicate email) surface inline near the relevant field where possible, otherwise as a top-of-form banner.
