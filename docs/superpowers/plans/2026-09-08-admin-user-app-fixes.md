# Admin & User App Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix and extend the deposit/withdrawal review flow (reasons + screenshot proof), wire account suspension into the Inactive Accounts screen with signup documents visible, and fix four user-app bugs/requests (remove the floating buy button, confirm before exiting a trade, fix PnL showing 0, show the user's signup photo).

**Architecture:** This app has **no test framework** (`package.json` only has `dev`, `build`, `lint`, `typecheck` scripts — no jest/vitest). Every task's "verify" step is `npm run typecheck` (and `npm run lint` on the final task) plus a manual check against the running dev server. There is no CI to lean on — treat typecheck + manual verification as the real gate.

Two different DB access layers exist and this plan keeps using both exactly where the codebase already does:
- **Users** (`users` collection) are read/written through the **raw MongoDB driver** — `lib/db.ts` (`getUsersCollection()`) + the `UserDoc` type in `lib/auth.ts`. The Mongoose `User` model in `lib/models.ts:224` is dead code (nothing imports it) — do not use it, do not "fix" it, leave it alone.
- **Orders, Wallets, PaymentRequests, CompanyProfile** are read/written through **Mongoose** — `lib/models.ts` + `lib/mongoose.ts`.

Every image (signup Aadhaar/PAN/selfie, deposit screenshots) is stored **as a Buffer directly in MongoDB**, the same pattern already used for the company QR code (`lib/models.ts:162-186`, `ICompanyProfile.qrImage`/`qrMimeType`, served by `app/api/wallet/deposit-qr/route.ts`). This repo has no S3/Cloudinary integration and the existing disk-based upload helper (`lib/payments.ts`, writes to `public/uploads/payments/`) is being replaced by the blob pattern per explicit product decision — do not add a new disk-storage path.

**Tech Stack:** Next.js 16 (App Router), React 19, MongoDB (raw driver `mongodb` + `mongoose`), Tailwind v4, no test runner.

**Spec:** This document — requirements were gathered directly from the user's request plus live codebase exploration (no separate spec file exists).

## Global Constraints

- No new npm dependencies. No S3/Cloudinary — all images are Mongo Buffers, matching `ICompanyProfile.qrImage`.
- Never widen what `/api/auth/me`, `/api/admin/users` (list), or `/api/admin/payments` (list) return to include raw image Buffers — these are hit on every page load / list view and must stay light. Buffers are only ever served one-at-a-time through dedicated per-document routes.
- Keep `app/admin/deposits/page.tsx` and `app/admin/withdrawals/page.tsx` as separate files (existing convention — they're already near-duplicates of each other for deposit vs withdrawal columns); do not introduce a new shared abstraction across them.
- Run `npm run typecheck` after every task before moving on. Fix any error before continuing.

---

## Task 1: Add blob image fields to the User and PaymentRequest data models

**Files:**
- Modify: `lib/auth.ts:10-31` (`UserDoc` interface), `lib/auth.ts:87-89` (`getAuthUser` projection)
- Modify: `app/api/admin/users/route.ts:18-22` (projection)
- Modify: `lib/models.ts:60-76` (`IPaymentRequest`), `lib/models.ts:139-160` (`PaymentRequestSchema`)

**Interfaces:**
- Produces: `UserDoc` gains `aadhaarFrontImage?: Buffer`, `aadhaarFrontMimeType?: string`, `aadhaarBackImage?: Buffer`, `aadhaarBackMimeType?: string`, `panCardImage?: Buffer`, `panCardMimeType?: string`, `selfieImage?: Buffer`, `selfieMimeType?: string`.
- Produces: `IPaymentRequest` drops `screenshotPath?: string`, gains `screenshotImage?: Buffer`, `screenshotMimeType?: string`.
- Consumed by: Task 2 (writes these fields), Task 3 (reads/serves them), Task 4 (renders them), Task 6 (writes/reads screenshot fields).

- [ ] **Step 1: Add the 8 image fields to `UserDoc`**

In `lib/auth.ts`, replace lines 10-31:

```ts
export interface UserDoc {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  fullName: string;
  mobile: string;
  gender?: string;
  maritalStatus?: string;
  monthlyIncome?: string;
  employmentType?: string;
  taxPayer?: string;
  dob?: string;
  address?: string;
  aadhaar?: string;
  pan?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  createdAt: Date;
  role?: string;
  status?: UserStatus;
  aadhaarFrontImage?: Buffer;
  aadhaarFrontMimeType?: string;
  aadhaarBackImage?: Buffer;
  aadhaarBackMimeType?: string;
  panCardImage?: Buffer;
  panCardMimeType?: string;
  selfieImage?: Buffer;
  selfieMimeType?: string;
}
```

- [ ] **Step 2: Stop `/api/auth/me` (via `getAuthUser`) from fetching image buffers on every request**

In `lib/auth.ts`, replace the `getAuthUser` body (currently lines 78-92):

```ts
const IMAGE_BUFFER_FIELDS = {
  aadhaarFrontImage: 0,
  aadhaarBackImage: 0,
  panCardImage: 0,
  selfieImage: 0,
} as const;

export async function getAuthUser(
  request: NextRequest
): Promise<SafeUser | null> {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  const userId = await verifyToken(token);
  if (!userId || !ObjectId.isValid(userId)) return null;

  const users = await getUsersCollection();
  const user = await users.findOne(
    { _id: new ObjectId(userId) },
    { projection: IMAGE_BUFFER_FIELDS }
  );
  if (!user) return null;

  return sanitizeUser(user);
}
```

- [ ] **Step 3: Exclude image buffers from the admin user list projection**

In `app/api/admin/users/route.ts`, change line 20 from:

```ts
    .project<UserDoc>({ passwordHash: 0 })
```

to:

```ts
    .project<UserDoc>({
      passwordHash: 0,
      aadhaarFrontImage: 0,
      aadhaarBackImage: 0,
      panCardImage: 0,
      selfieImage: 0,
    })
```

- [ ] **Step 4: Swap `screenshotPath` for blob fields on `PaymentRequest`**

In `lib/models.ts`, in the `IPaymentRequest` interface (lines 60-76), replace:

```ts
  screenshotPath?: string;
```

with:

```ts
  screenshotImage?: Buffer;
  screenshotMimeType?: string;
```

In the `PaymentRequestSchema` (lines 139-160), replace:

```ts
  screenshotPath: { type: String },
```

with:

```ts
  screenshotImage: { type: Buffer },
  screenshotMimeType: { type: String },
```

- [ ] **Step 5: Typecheck**

Run: `npm run typecheck`
Expected: fails on the 3 remaining `screenshotPath` references (`app/admin/deposits/page.tsx`, `app/api/payments/deposit/route.ts`) — that's expected, they're fixed in Task 6. Confirm there are no *other* new errors (e.g. in `lib/auth.ts` or `app/api/admin/users/route.ts`).

- [ ] **Step 6: Commit**

```bash
git add lib/auth.ts app/api/admin/users/route.ts lib/models.ts
git commit -m "Add blob image fields to User and PaymentRequest models"
```

---

## Task 2: Persist signup documents (Aadhaar front/back, PAN, selfie) as blobs

**Files:**
- Modify: `components/signup-form.tsx` (file capture + submit)
- Modify: `app/api/auth/register/route.ts` (multipart parsing + storage)
- Create: `lib/signup-documents.ts` (shared file validation helper)

**Interfaces:**
- Consumes: `UserDoc` image fields from Task 1.
- Produces: `saveSignupImage(file, allowedTypes, label): Promise<{ buffer: Buffer; mimeType: string }>` in `lib/signup-documents.ts`, used by `register/route.ts`.

- [ ] **Step 1: Create the shared validation helper**

Create `lib/signup-documents.ts`:

```ts
const MAX_BYTES = 5 * 1024 * 1024;

export async function saveSignupImage(
  file: File,
  allowedTypes: Set<string>,
  label: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  if (!allowedTypes.has(file.type)) {
    throw new Error(`${label} must be a JPG, PNG, WebP image${allowedTypes.has("application/pdf") ? " or PDF" : ""}`);
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    throw new Error(`${label} must be under 5MB`);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  return { buffer, mimeType: file.type };
}
```

- [ ] **Step 2: Make the signup form capture real files (not just filenames) and submit multipart**

In `components/signup-form.tsx`:

Replace the state declarations (lines 52-56):

```ts
  const [formData, setFormData] = useState(initialFormData);
  const [files, setFiles] = useState<Record<string, File>>({});
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
```

Replace `onFile` (lines 80-83):

```ts
  const onFile = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setFiles((prev) => ({ ...prev, [key]: file }));
  };
```

Replace `handleSubmit` (lines 85-128) — swap the JSON body for a `FormData` body and validate the documents/selfie are present:

```ts
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (
      !formData.gender ||
      !formData.maritalStatus ||
      !formData.monthlyIncome.trim() ||
      !formData.employmentType ||
      !formData.taxPayer
    ) {
      setError("Please complete gender, marital status, monthly income, occupation, and tax details.");
      setLoading(false);
      return;
    }

    if (!files.aadhaarFront || !files.aadhaarBack || !files.panCard || !selfieFile) {
      setError("Please upload Aadhaar front, Aadhaar back, PAN card, and a selfie.");
      setLoading(false);
      return;
    }

    try {
      const body = new FormData();
      for (const [key, value] of Object.entries(formData)) {
        body.append(key, value);
      }
      body.append("aadhaarFront", files.aadhaarFront);
      body.append("aadhaarBack", files.aadhaarBack);
      body.append("panCard", files.panCard);
      body.append("selfie", selfieFile);

      const res = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        body,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      await refresh();
      if (data.user?.status === "pending") {
        router.push("/app/pending");
      } else {
        router.push("/app/dashboard");
      }
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };
```

Update the document file inputs (lines 413-437) to show the real filename via `files[doc.key]?.name`:

```tsx
          {[
            { key: "aadhaarFront", label: "Aadhaar Front" },
            { key: "aadhaarBack", label: "Aadhaar Back" },
            { key: "panCard", label: "PAN Card" },
          ].map((doc) => (
            <div className="signup-field" key={doc.key}>
              <Label htmlFor={doc.key}>{doc.label}</Label>
              <label className="signup-file">
                <Upload size={15} className="signup-file-icon" />
                <span className={files[doc.key] ? "signup-file-name" : ""}>
                  {files[doc.key]?.name ?? "No file chosen"}
                </span>
                <span className="signup-file-btn">Choose File</span>
                <input
                  id={doc.key}
                  name={doc.key}
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={onFile(doc.key)}
                  required
                />
              </label>
            </div>
          ))}
```

Update the selfie fieldset (lines 442-469) to keep both the file and a preview URL, and make it required:

```tsx
      <fieldset className="signup-section">
        <legend className="signup-section-title">Selfie</legend>
        <label className="signup-selfie">
          <input
            type="file"
            accept="image/*"
            capture="user"
            className="sr-only"
            required
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setSelfieFile(file);
                setSelfiePreview(URL.createObjectURL(file));
              }
            }}
          />
          {selfiePreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={selfiePreview} alt="Captured selfie preview" className="signup-selfie-img" />
          ) : (
            <>
              <span className="signup-selfie-icon">
                <Camera size={22} />
              </span>
              <span>Tap to capture selfie</span>
            </>
          )}
        </label>
      </fieldset>
```

- [ ] **Step 3: Accept multipart form data on the register API and store the buffers**

Replace `app/api/auth/register/route.ts` in full:

```ts
import bcrypt from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";

import { getUsersCollection } from "@/lib/db";
import { sanitizeUser, setAuthCookie, signToken } from "@/lib/auth";
import { saveSignupImage } from "@/lib/signup-documents";

const DOC_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const SELFIE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const text = (key: string) => String(form.get(key) ?? "").trim();

  const email = text("email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const fullName = text("fullName");
  const mobile = text("mobile");

  if (!email || !password || !fullName || !mobile) {
    return NextResponse.json(
      { error: "Email, password, full name, and mobile are required" },
      { status: 400 }
    );
  }

  const gender = text("gender");
  const maritalStatus = text("maritalStatus");
  const monthlyIncome = text("monthlyIncome");
  const employmentType = text("employmentType");
  const taxPayer = text("taxPayer");

  if (!gender || !maritalStatus || !monthlyIncome || !employmentType || !taxPayer) {
    return NextResponse.json(
      { error: "Gender, marital status, monthly income, occupation, and tax details are required" },
      { status: 400 }
    );
  }

  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 }
    );
  }

  const aadhaarFront = form.get("aadhaarFront");
  const aadhaarBack = form.get("aadhaarBack");
  const panCard = form.get("panCard");
  const selfie = form.get("selfie");

  if (
    !(aadhaarFront instanceof File) || aadhaarFront.size === 0 ||
    !(aadhaarBack instanceof File) || aadhaarBack.size === 0 ||
    !(panCard instanceof File) || panCard.size === 0 ||
    !(selfie instanceof File) || selfie.size === 0
  ) {
    return NextResponse.json(
      { error: "Aadhaar front, Aadhaar back, PAN card, and a selfie are required" },
      { status: 400 }
    );
  }

  let aadhaarFrontDoc, aadhaarBackDoc, panCardDoc, selfieDoc;
  try {
    aadhaarFrontDoc = await saveSignupImage(aadhaarFront, DOC_TYPES, "Aadhaar front");
    aadhaarBackDoc = await saveSignupImage(aadhaarBack, DOC_TYPES, "Aadhaar back");
    panCardDoc = await saveSignupImage(panCard, DOC_TYPES, "PAN card");
    selfieDoc = await saveSignupImage(selfie, SELFIE_TYPES, "Selfie");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process uploaded documents";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const users = await getUsersCollection();
  const passwordHash = await bcrypt.hash(password, 10);

  // Rely on the unique-email index for duplicate detection — a separate
  // findOne would race under concurrent registrations. Mongo rejects the
  // duplicate insert atomically with error code 11000.
  let result;
  try {
    result = await users.insertOne({
      email,
      passwordHash,
      fullName,
      mobile,
      gender,
      maritalStatus,
      monthlyIncome,
      employmentType,
      taxPayer,
      dob: text("dob") || undefined,
      address: text("address") || undefined,
      aadhaar: text("aadhaar") || undefined,
      pan: text("pan") || undefined,
      bankName: text("bankName") || undefined,
      accountNumber: text("accountNumber") || undefined,
      ifsc: text("ifsc") || undefined,
      role: "user",
      status: "pending",
      createdAt: new Date(),
      aadhaarFrontImage: aadhaarFrontDoc.buffer,
      aadhaarFrontMimeType: aadhaarFrontDoc.mimeType,
      aadhaarBackImage: aadhaarBackDoc.buffer,
      aadhaarBackMimeType: aadhaarBackDoc.mimeType,
      panCardImage: panCardDoc.buffer,
      panCardMimeType: panCardDoc.mimeType,
      selfieImage: selfieDoc.buffer,
      selfieMimeType: selfieDoc.mimeType,
    });
  } catch (err) {
    const code = (err as { code?: number } | null)?.code;
    if (code === 11000) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }
    throw err;
  }

  const token = await signToken(result.insertedId.toString());
  await setAuthCookie(token);

  const user = await users.findOne(
    { _id: result.insertedId },
    { projection: { aadhaarFrontImage: 0, aadhaarBackImage: 0, panCardImage: 0, selfieImage: 0 } }
  );
  if (!user) {
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
  }

  return NextResponse.json({ user: sanitizeUser(user) }, { status: 201 });
}
```

- [ ] **Step 4: Typecheck**

Run: `npm run typecheck`
Expected: no errors related to `signup-form.tsx`, `register/route.ts`, or `signup-documents.ts`.

- [ ] **Step 5: Manual verification**

Start the dev server, go to `/app/signup`, fill the form, attach 3 document images and a selfie, submit. Expect redirect to `/app/pending` (new signups are `status: "pending"`). If any of the 4 files is missing, expect the inline error "Please upload Aadhaar front, Aadhaar back, PAN card, and a selfie." and no request sent.

- [ ] **Step 6: Commit**

```bash
git add components/signup-form.tsx app/api/auth/register/route.ts lib/signup-documents.ts
git commit -m "Persist signup documents and selfie as image blobs"
```

---

## Task 3: Serve stored documents/photo through dedicated blob routes

**Files:**
- Create: `app/api/admin/users/[id]/document/[field]/route.ts`
- Create: `app/api/user/photo/route.ts`

**Interfaces:**
- Consumes: `UserDoc` image fields from Task 1/2.
- Produces: `GET /api/admin/users/{id}/document/{field}` (field ∈ `aadhaarFront|aadhaarBack|panCard|selfie`), `GET /api/user/photo` — both used by Task 4 and Task 10.

- [ ] **Step 1: Admin document-serving route**

Create `app/api/admin/users/[id]/document/[field]/route.ts`:

```ts
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { getUsersCollection } from "@/lib/db";

const FIELD_MAP: Record<string, { image: string; mime: string }> = {
  aadhaarFront: { image: "aadhaarFrontImage", mime: "aadhaarFrontMimeType" },
  aadhaarBack: { image: "aadhaarBackImage", mime: "aadhaarBackMimeType" },
  panCard: { image: "panCardImage", mime: "panCardMimeType" },
  selfie: { image: "selfieImage", mime: "selfieMimeType" },
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; field: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id, field } = await params;
  const mapping = FIELD_MAP[field];
  if (!mapping || !ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid document request" }, { status: 400 });
  }

  const users = await getUsersCollection();
  const doc = await users.findOne(
    { _id: new ObjectId(id) },
    { projection: { [mapping.image]: 1, [mapping.mime]: 1 } }
  );

  const record = doc as unknown as Record<string, Buffer | string | undefined> | null;
  const bytes = record?.[mapping.image] as Buffer | undefined;
  if (!doc || !bytes || !bytes.length) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": (record?.[mapping.mime] as string) || "image/jpeg",
      "Cache-Control": "private, max-age=60",
    },
  });
}
```

- [ ] **Step 2: Self-serve photo route (for the user's own profile page)**

Create `app/api/user/photo/route.ts`:

```ts
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireAuth } from "@/lib/auth";
import { getUsersCollection } from "@/lib/db";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (isAuthError(auth)) return auth;

  const users = await getUsersCollection();
  const doc = await users.findOne(
    { _id: new ObjectId(auth._id) },
    { projection: { selfieImage: 1, selfieMimeType: 1 } }
  );

  if (!doc?.selfieImage || !doc.selfieImage.length) {
    return NextResponse.json({ error: "No photo on file" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(doc.selfieImage), {
    headers: {
      "Content-Type": doc.selfieMimeType || "image/jpeg",
      "Cache-Control": "private, max-age=60",
    },
  });
}
```

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add app/api/admin/users/[id]/document/[field]/route.ts app/api/user/photo/route.ts
git commit -m "Add blob-serving routes for signup documents and user photo"
```

---

## Task 4: Show suspended accounts and signup documents on the Inactive Accounts page

**Files:**
- Modify: `app/api/admin/users/route.ts` (support multiple statuses)
- Modify: `app/admin/inactive/page.tsx`

**Interfaces:**
- Consumes: `GET /api/admin/users/{id}/document/{field}` from Task 3.
- Produces: `GET /api/admin/users?status=pending,suspended` (comma-separated statuses).

**Context:** Today, "Suspend" (`app/admin/page.tsx:333-356`, `confirmSuspend`) sets `status: "suspended"` via `PATCH /api/admin/users/{id}`, but the Inactive Accounts page only ever fetches `status=pending` (`app/admin/inactive/page.tsx:60`), so suspended accounts never appear there. This task makes the page list both.

- [ ] **Step 1: Support a comma-separated status filter**

In `app/api/admin/users/route.ts`, replace lines 13-16:

```ts
  const filter: Record<string, unknown> = { role: { $ne: "admin" } };
  if (status) {
    const statuses = status.split(",").map((s) => s.trim()).filter(Boolean);
    if (statuses.length > 1) {
      filter.status = { $in: statuses };
    } else if (statuses.length === 1) {
      filter.status = statuses[0];
    }
  }
```

- [ ] **Step 2: Fetch both pending and suspended accounts, and add document thumbnails + per-status actions**

Replace `app/admin/inactive/page.tsx` in full:

```tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type InactiveUser = {
  _id: string;
  fullName: string;
  email: string;
  mobile?: string;
  gender?: string;
  maritalStatus?: string;
  monthlyIncome?: string;
  employmentType?: string;
  taxPayer?: string;
  dob?: string;
  address?: string;
  aadhaar?: string;
  pan?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  createdAt?: string;
  status?: "pending" | "active" | "rejected" | "suspended";
};

const DOCUMENTS: { key: string; label: string }[] = [
  { key: "aadhaarFront", label: "Aadhaar Front" },
  { key: "aadhaarBack", label: "Aadhaar Back" },
  { key: "panCard", label: "PAN Card" },
  { key: "selfie", label: "Selfie" },
];

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-sm text-foreground break-words">{value?.trim() || "—"}</p>
    </div>
  );
}

function DocumentThumb({ userId, docKey, label }: { userId: string; docKey: string; label: string }) {
  const [missing, setMissing] = useState(false);
  const src = `/api/admin/users/${userId}/document/${docKey}`;

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {missing ? (
        <p className="mt-1 text-xs text-muted-foreground">Not uploaded</p>
      ) : (
        <a href={src} target="_blank" rel="noreferrer" className="mt-1 block w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={label}
            className="h-24 w-24 rounded-lg border border-border object-cover"
            onError={() => setMissing(true)}
          />
        </a>
      )}
    </div>
  );
}

export default function InactiveAccountsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [accounts, setAccounts] = useState<InactiveUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/admin/users?status=pending,suspended");
      if (!res.ok) {
        setError(
          res.status === 403 ? "Forbidden: admin access required." : "Failed to load inactive accounts."
        );
        return;
      }
      const data = await res.json();
      setAccounts(data.users || []);
    } catch {
      setError("Failed to load inactive accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user) router.replace("/app");
      else if (!isAdmin) router.replace("/app/dashboard");
    }
  }, [authLoading, user, isAdmin, router]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    void load();
  }, [user, isAdmin, load]);

  if (authLoading || !user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d] text-white">
        <div className="text-center">
          <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-[var(--gold-bright)] animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-gray-400 font-medium">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  const review = async (id: string, status: "active" | "rejected") => {
    setActionError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to update account.");
        return;
      }
      setAccounts((prev) => prev.filter((item) => item._id !== id));
    } catch {
      setActionError("Failed to update account.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 py-2">
        <Link
          href="/admin"
          className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} />
          Admin
        </Link>

        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <UserCheck size={20} className="text-[var(--gold)]" />
          Inactive Accounts
        </h1>
        <p className="text-sm text-muted-foreground">
          New signups stay pending until you approve them, and suspended accounts land here too.
          Review the full application details and uploaded documents below.
        </p>

        {actionError ? (
          <p className="text-sm font-semibold text-red-500" role="alert">
            {actionError}
          </p>
        ) : null}

        {error ? (
          <Card className="border-red-500/20 bg-red-500/5 text-center p-8">
            <CardContent className="pt-6">
              <p className="text-red-500 font-semibold">{error}</p>
            </CardContent>
          </Card>
        ) : loading ? (
          <p className="py-8 text-sm text-muted-foreground">Loading inactive accounts...</p>
        ) : accounts.length === 0 ? (
          <Card className="border border-border">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No inactive accounts waiting for review.
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {accounts.map((acc) => (
              <Card key={acc._id} className="border border-border">
                <CardContent className="flex flex-col gap-4 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-lg font-bold text-foreground">{acc.fullName}</p>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                            acc.status === "suspended"
                              ? "border-red-500/30 bg-red-500/10 text-red-500"
                              : "border-[var(--gold-bright)]/35 bg-[var(--gold)]/10 text-[var(--gold-soft)]"
                          }`}
                        >
                          {acc.status === "suspended" ? "Suspended" : "Pending"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{acc.email}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Applied{" "}
                        {acc.createdAt ? new Date(acc.createdAt).toLocaleString() : "—"}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {acc.status === "suspended" ? (
                        <Button
                          size="sm"
                          disabled={busyId === acc._id}
                          onClick={() => void review(acc._id, "active")}
                        >
                          Reactivate
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            disabled={busyId === acc._id}
                            onClick={() => void review(acc._id, "active")}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busyId === acc._id}
                            onClick={() => void review(acc._id, "rejected")}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                    <Detail label="Mobile" value={acc.mobile} />
                    <Detail label="Gender" value={acc.gender} />
                    <Detail label="Marital status" value={acc.maritalStatus} />
                    <Detail label="Date of birth" value={acc.dob} />
                    <Detail label="Monthly income" value={acc.monthlyIncome} />
                    <Detail label="Occupation" value={acc.employmentType} />
                    <Detail label="Tax payer" value={acc.taxPayer} />
                    <Detail label="Aadhaar" value={acc.aadhaar} />
                    <Detail label="PAN" value={acc.pan} />
                    <Detail label="Bank name" value={acc.bankName} />
                    <Detail label="Account number" value={acc.accountNumber} />
                    <Detail label="IFSC" value={acc.ifsc} />
                    <div className="sm:col-span-2 md:col-span-3">
                      <Detail label="Address" value={acc.address} />
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Uploaded Documents
                    </p>
                    <div className="flex flex-wrap gap-4">
                      {DOCUMENTS.map((doc) => (
                        <DocumentThumb key={doc.key} userId={acc._id} docKey={doc.key} label={doc.label} />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
```

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 4: Manual verification**

In the dev server: suspend an active account from `/admin` (Suspend → Confirm Suspend), then open `/admin/inactive` and confirm it now appears with a "Suspended" badge and a "Reactivate" button. Confirm a fresh pending signup still shows "Approve"/"Reject" and its 4 document thumbnails render (or show "Not uploaded" for accounts created before Task 2 shipped).

- [ ] **Step 5: Commit**

```bash
git add app/api/admin/users/route.ts app/admin/inactive/page.tsx
git commit -m "List suspended accounts alongside pending ones and show signup documents"
```

---

## Task 5: Collect and display a reason for deposit/withdrawal rejections

**Files:**
- Modify: `app/admin/deposits/page.tsx`
- Modify: `app/admin/withdrawals/page.tsx`
- Modify: `app/app/fund/history/page.tsx:94-96`

**Interfaces:**
- Consumes: `PATCH /api/admin/payments/{id}` with `{status, adminNote}` — already implemented and functional (`app/api/admin/payments/[id]/route.ts:64-65`); no backend change needed.

**Context:** `adminNote` already exists end-to-end in the schema, the review API, and the user history display — the only gap is that the admin UI never collects it before calling Approve/Reject.

- [ ] **Step 1: Add a reject-reason modal to the deposits admin page**

In `app/admin/deposits/page.tsx`, replace the `review` function and the imports/state around it. First add `useState` for the modal (already imported `useState`), then replace lines 90-110 (`const review = ...`) with:

```ts
  const [rejectTarget, setRejectTarget] = useState<DepositRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);

  const approve = async (id: string) => {
    setActionError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to update deposit.");
        return;
      }
      setRequests((prev) => prev.filter((r) => r._id !== id));
    } catch {
      setActionError("Failed to update deposit.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      setRejectError("Enter a reason for the client.");
      return;
    }
    setRejectError(null);
    setBusyId(rejectTarget._id);
    try {
      const res = await fetch(`/api/admin/payments/${rejectTarget._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected", adminNote: rejectReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRejectError(data.error || "Failed to reject deposit.");
        return;
      }
      setRequests((prev) => prev.filter((r) => r._id !== rejectTarget._id));
      setRejectTarget(null);
      setRejectReason("");
    } catch {
      setRejectError("Failed to reject deposit.");
    } finally {
      setBusyId(null);
    }
  };
```

Replace the Approve/Reject buttons (lines 204-219):

```tsx
                            <button
                              type="button"
                              disabled={busyId === r._id}
                              onClick={() => void approve(r._id)}
                              className="whitespace-nowrap shrink-0 rounded-md border border-green-500/30 bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-500 transition hover:bg-green-500/20 disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busyId === r._id}
                              onClick={() => {
                                setActionError(null);
                                setRejectError(null);
                                setRejectReason("");
                                setRejectTarget(r);
                              }}
                              className="whitespace-nowrap shrink-0 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-500 transition hover:bg-red-500/20 disabled:opacity-50"
                            >
                              Reject
                            </button>
```

Add the reason modal right before the closing `</DashboardLayout>` (after the `<Card>` closes, still inside the outer `<div>`):

```tsx
        {rejectTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setRejectTarget(null)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-semibold text-foreground">Reject deposit</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {rejectTarget.userId?.fullName || "Unknown"} &middot; {formatInr(rejectTarget.amount)}
              </p>
              <label className="mt-3 block text-xs font-semibold text-muted-foreground">
                Reason (shown to the client)
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={3}
                  placeholder="e.g. Screenshot does not match the amount"
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
              {rejectError && (
                <p className="mt-2 text-sm font-semibold text-red-500" role="alert">
                  {rejectError}
                </p>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  disabled={busyId === rejectTarget._id}
                  className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmReject()}
                  disabled={busyId === rejectTarget._id}
                  className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-500 disabled:opacity-50"
                >
                  {busyId === rejectTarget._id ? "Rejecting..." : "Confirm Reject"}
                </button>
              </div>
            </div>
          </div>
        )}
```

- [ ] **Step 2: Apply the identical pattern to the withdrawals admin page**

In `app/admin/withdrawals/page.tsx`, apply the same change: rename the `DepositRequest`-equivalent references to `WithdrawalRequest`, replace `review` (lines 87-107) with `approve`/`confirmReject`/state exactly as above but targeting `WithdrawalRequest` and calling it "Reject withdrawal" in the modal heading, and add `formatInr` import usage (already present as a local function in this file — reuse it), and replace the Approve/Reject buttons (lines 187-202) and add the same modal before `</DashboardLayout>`.

- [ ] **Step 3: Label the reason clearly in the user's history view**

In `app/app/fund/history/page.tsx`, replace lines 94-96:

```tsx
                {item.adminNote ? (
                  <p
                    className={`mt-1 text-xs ${
                      item.status === "rejected"
                        ? "font-semibold text-red-500"
                        : "text-muted-foreground"
                    }`}
                  >
                    {item.status === "rejected" ? "Rejection reason: " : "Note: "}
                    {item.adminNote}
                  </p>
                ) : null}
```

- [ ] **Step 4: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 5: Manual verification**

Submit a deposit request as a user, then in `/admin/deposits` click Reject with an empty reason (expect inline error "Enter a reason for the client."), then fill a reason and confirm — the row should disappear from the pending list. Log back in as the user, open Deposit History, and confirm "Rejection reason: <text>" shows in red. Repeat for a withdrawal in `/admin/withdrawals`.

- [ ] **Step 6: Commit**

```bash
git add app/admin/deposits/page.tsx app/admin/withdrawals/page.tsx app/app/fund/history/page.tsx
git commit -m "Require and surface a reason when rejecting deposit or withdrawal requests"
```

---

## Task 6: Require a deposit screenshot from the user and show it (as a blob) in admin

**Files:**
- Modify: `lib/payments.ts` (disk write → buffer validation)
- Modify: `app/api/payments/deposit/route.ts`
- Modify: `app/app/fund/add/page.tsx`
- Modify: `app/api/admin/payments/route.ts`
- Modify: `app/admin/deposits/page.tsx`
- Create: `app/api/admin/payments/[id]/screenshot/route.ts`

**Interfaces:**
- Consumes: `screenshotImage`/`screenshotMimeType` fields on `PaymentRequest` from Task 1.
- Produces: `GET /api/admin/payments/{id}/screenshot`; `payments[].hasScreenshot: boolean` on `GET /api/admin/payments`.

- [ ] **Step 1: Replace the disk-writing helper with a buffer-returning validator**

Replace `lib/payments.ts` in full:

```ts
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function readPaymentScreenshot(
  file: File
): Promise<{ buffer: Buffer; mimeType: string }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Screenshot must be a JPG, PNG, or WebP image");
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    throw new Error("Screenshot must be under 5MB");
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  return { buffer, mimeType: file.type };
}
```

- [ ] **Step 2: Store the screenshot as a blob on the deposit request**

In `app/api/payments/deposit/route.ts`, replace the import (line 7):

```ts
import { readPaymentScreenshot } from "@/lib/payments";
```

Replace the variable declarations (lines 17-20):

```ts
  let amount = 0;
  let utr: string | undefined;
  let method = "upi";
  let screenshotImage: Buffer | undefined;
  let screenshotMimeType: string | undefined;
```

Replace the screenshot handling block (lines 46-54):

```ts
    const screenshot = formData.get("screenshot");
    if (screenshot instanceof File && screenshot.size > 0) {
      try {
        const saved = await readPaymentScreenshot(screenshot);
        screenshotImage = saved.buffer;
        screenshotMimeType = saved.mimeType;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to save screenshot";
        return NextResponse.json({ error: message }, { status: 400 });
      }
    }
```

Add a required-screenshot check right after the amount validation (after line 59, `if (!Number.isFinite(amount) ...) { ... }`):

```ts
  if (!screenshotImage) {
    return NextResponse.json({ error: "Upload a payment screenshot to submit a deposit" }, { status: 400 });
  }
```

Replace the `PaymentRequest.create` call (lines 62-74):

```ts
  await connectToDatabase();
  const payment = await PaymentRequest.create({
    userId: new mongoose.Types.ObjectId(auth._id),
    type: "deposit",
    amount,
    status: "pending",
    screenshotImage,
    screenshotMimeType,
    utr,
    payoutMethod: method === "bank" ? "bank" : "upi",
    payoutDetails: method.toUpperCase(),
    source: "client",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
```

- [ ] **Step 3: Add a required screenshot upload to the Add Fund UI**

In `app/app/fund/add/page.tsx`, add state in `AddFundPage` (after line 54, `const [error, setError] = useState<string | null>(null);`):

```ts
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
```

Replace `submit` (lines 103-124):

```ts
  const submit = async () => {
    if (!method || !ready) return;
    if (!screenshot) {
      setError("Upload a screenshot of your payment before submitting.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("amount", String(parsedAmount));
      body.append("method", method);
      body.append("screenshot", screenshot);

      const res = await fetch("/api/payments/deposit", {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Deposit request failed.");
        return;
      }
      router.push("/app/fund/history?type=deposit");
    } catch {
      setError("Server connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };
```

Pass the new state into `ConfirmDeposit` (replace the `<ConfirmDeposit ... />` call around lines 202-216):

```tsx
          <ConfirmDeposit
            amount={parsedAmount}
            method={method}
            config={config}
            copied={copied}
            loading={loading}
            error={error}
            screenshotPreview={screenshotPreview}
            onSelectScreenshot={(file) => {
              setScreenshot(file);
              setScreenshotPreview(file ? URL.createObjectURL(file) : null);
              setError(null);
            }}
            onCopyUpi={() => void copyUpi()}
            onDownloadQr={() => void downloadQr()}
            onSubmit={() => void submit()}
            onCancel={() => {
              setStep("form");
              setError(null);
            }}
          />
```

Update the `ConfirmDeposit` component signature and body (lines 223-351) to accept and render the upload field. Replace the function signature (lines 223-245):

```tsx
function ConfirmDeposit({
  amount,
  method,
  config,
  copied,
  loading,
  error,
  screenshotPreview,
  onSelectScreenshot,
  onCopyUpi,
  onDownloadQr,
  onSubmit,
  onCancel,
}: {
  amount: number;
  method: DepositMethod;
  config: PayConfig | null;
  copied: boolean;
  loading: boolean;
  error: string | null;
  screenshotPreview: string | null;
  onSelectScreenshot: (file: File | null) => void;
  onCopyUpi: () => void;
  onDownloadQr: () => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
```

Add the upload block right before the `{error ? ...}` line (currently line 322, immediately after the three `method === ...` blocks close):

```tsx
      <div className="mt-5">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Payment screenshot
        </p>
        <label className="mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-5 text-center">
          {screenshotPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={screenshotPreview} alt="Payment screenshot preview" className="h-32 w-32 rounded-lg object-cover" />
          ) : (
            <span className="text-xs text-muted-foreground">
              Upload a screenshot of your payment receipt
            </span>
          )}
          <span className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold">
            {screenshotPreview ? "Change screenshot" : "Choose screenshot"}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => onSelectScreenshot(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>
```

- [ ] **Step 4: Exclude the screenshot buffer from the admin payments list, add a `hasScreenshot` flag**

In `app/api/admin/payments/route.ts`, replace lines 40-58:

```ts
  return NextResponse.json({
    payments: payments.map((p) => {
      const user = byId.get(String(p.userId));
      const { screenshotImage, ...rest } = p;
      return {
        ...rest,
        _id: String(rest._id),
        hasScreenshot: Boolean(screenshotImage && (screenshotImage as Buffer).length),
        userId: user
          ? {
              _id: String(user._id),
              fullName: user.fullName,
              email: user.email,
              mobile: user.mobile,
              status: user.status,
            }
          : rest.userId,
      };
    }),
    pendingCount,
  });
```

- [ ] **Step 5: Serve the screenshot blob to admins**

Create `app/api/admin/payments/[id]/screenshot/route.ts`:

```ts
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid payment id" }, { status: 400 });
  }

  await connectToDatabase();
  const payment = await PaymentRequest.findById(id).select("screenshotImage screenshotMimeType");
  if (!payment?.screenshotImage || !payment.screenshotImage.length) {
    return NextResponse.json({ error: "Screenshot not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(payment.screenshotImage), {
    headers: {
      "Content-Type": payment.screenshotMimeType || "image/jpeg",
      "Cache-Control": "private, max-age=60",
    },
  });
}
```

- [ ] **Step 6: Show the screenshot thumbnail in the admin deposits table**

In `app/admin/deposits/page.tsx`, replace the `DepositRequest` interface (lines 11-25) — swap `screenshotPath?: string;` for `hasScreenshot?: boolean;`:

```ts
interface DepositRequest {
  _id: string;
  amount: number;
  utr?: string;
  hasScreenshot?: boolean;
  payoutMethod?: string;
  payoutDetails?: string;
  createdAt: string;
  userId?: {
    _id: string;
    fullName: string;
    email: string;
    mobile?: string;
  };
}
```

Replace the screenshot link (lines 188-197):

```tsx
                          {r.hasScreenshot ? (
                            <a
                              href={`/api/admin/payments/${r._id}/screenshot`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[var(--gold-soft)] underline"
                            >
                              View screenshot
                            </a>
                          ) : (
                            <span className="text-muted-foreground/70">No screenshot</span>
                          )}
```

- [ ] **Step 7: Delete the now-unused disk upload directory placeholder**

The `public/uploads/payments/` directory is no longer written to. Leave the directory as-is (it only contains a `.gitkeep`, harmless) — do not delete it, since removing it isn't necessary for correctness and isn't part of this task's scope.

- [ ] **Step 8: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 9: Manual verification**

As a user, go to Add Fund, pick a method, on the confirm screen try "Submit Deposit" without choosing a screenshot (expect the inline error), then choose an image and submit successfully. As an admin, open `/admin/deposits`, confirm "View screenshot" opens the uploaded image in a new tab, and confirm a request with no screenshot (shouldn't be possible via the UI now, but verify the "No screenshot" fallback renders for any old test data).

- [ ] **Step 10: Commit**

```bash
git add lib/payments.ts app/api/payments/deposit/route.ts app/app/fund/add/page.tsx app/api/admin/payments/route.ts app/admin/deposits/page.tsx app/api/admin/payments/[id]/screenshot/route.ts
git commit -m "Require deposit payment screenshots and store/serve them as blobs"
```

---

## Task 7: Remove the floating main Buy button from the dashboard

**Files:**
- Modify: `app/app/dashboard/page.tsx`

**Interfaces:**
- None — this is a pure UI removal. Per-instrument buy/sell still lives entirely on `/app/trade/[symbol]` (`app/app/trade/[symbol]/page.tsx:316-333`), and clicking any market row still navigates there via `MarketQuoteRow`'s `onSelect` (`app/app/dashboard/page.tsx:71-74`) — neither is touched.

- [ ] **Step 1: Delete the floating CTA button and its now-unused `cn` import**

In `app/app/dashboard/page.tsx`, delete lines 81-94 (the `<div className="pointer-events-none fixed ...">...</div>` block).

Remove the now-unused import (line 13):

```ts
import { cn } from "@/lib/utils";
```

(Confirm `cn` has no other usage left in the file before removing — it does not, per the current file contents.)

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: no errors (an unused-import error would surface here if the import weren't removed).

- [ ] **Step 3: Manual verification**

Open `/app/dashboard`. Confirm no floating "Trade XAG/USD" button appears at the bottom. Confirm tapping a market row still navigates to `/app/trade/{symbol}` and the Buy/Sell buttons there still work.

- [ ] **Step 4: Commit**

```bash
git add app/app/dashboard/page.tsx
git commit -m "Remove floating main buy button from the dashboard"
```

---

## Task 8: Confirm before exiting a trade

**Files:**
- Modify: `components/live-order-card.tsx`

**Interfaces:**
- None new — `handleExit` behavior and the `POST /api/trades/{id}/close` call are unchanged, just gated behind a confirmation step. Used by `app/app/trading/page.tsx:131` and `app/app/orders/page.tsx:189` — both get the confirmation for free since they render this shared component.

- [ ] **Step 1: Add a confirm-exit overlay**

In `components/live-order-card.tsx`, add state (after line 48, `const [error, setError] = useState<string | null>(null);`):

```ts
  const [confirming, setConfirming] = useState(false);
```

Replace the Exit button (lines 171-179) to open the confirmation instead of calling `handleExit` directly:

```tsx
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={exiting}
            className="rounded-lg bg-foreground px-5 py-2 text-sm font-bold text-background transition hover:opacity-90 disabled:opacity-60"
          >
            {exiting ? "Exiting…" : "Exit"}
          </button>
```

Add the confirmation overlay right after the closing `</article>` tag's sibling `{error && (...)}` block, i.e. insert after line 186 (`)}` closing the `{error && ...}`) and before the final `</article>` — concretely, wrap the whole return in a fragment and append the overlay as a sibling of `<article>`. Replace the component's `return` statement (lines 90-189) with:

```tsx
  return (
    <>
      <article
        className={cn(
          "overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm",
          "border-l-[3px]",
          profit ? "border-l-emerald-500" : "border-l-rose-500"
        )}
      >
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="truncate text-[17px] font-bold tracking-tight">
                {asset?.pair ?? order.symbol}
              </h3>
              <span
                className={cn(
                  "shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-black tracking-[0.12em] uppercase",
                  isBuy
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                )}
              >
                {isBuy ? "BUY" : "SELL"}
              </span>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[11px] text-muted-foreground">Invested</p>
              <p className="mt-0.5 text-[15px] font-bold tabular-nums">
                {money(order.amount)}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            <div>
              <p className="text-[11px] text-muted-foreground">{isBuy ? "Buy Price" : "Sell Price"}</p>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                {formatLivePrice(order.symbol, order.entryPrice)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">{closed ? "Close Price" : "Live Price"}</p>
              <p className={cn("mt-0.5 text-[15px] font-semibold tabular-nums", liveTone)}>
                {formatLivePrice(order.symbol, mark)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Lot / Qty</p>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                {lot} x{" "}
                {qtyPerLot.toLocaleString("en-US", {
                  maximumFractionDigits: qtyPerLot >= 1 ? 2 : 6,
                })}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Position Size</p>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                {positionSize.toLocaleString("en-US", {
                  maximumFractionDigits: positionSize >= 1 ? 2 : 6,
                })}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3 border-t border-border px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">
              {closed ? "Realized P/L" : "Unrealized P/L"}
            </p>
            <p className={cn("mt-0.5 text-[15px] font-bold tabular-nums", liveTone)}>
              {pnlText(pnl, pnlPct)}
            </p>
          </div>

          {closed ? (
            <span className="rounded-lg bg-muted px-4 py-2 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Closed
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              disabled={exiting}
              className="rounded-lg bg-foreground px-5 py-2 text-sm font-bold text-background transition hover:opacity-90 disabled:opacity-60"
            >
              {exiting ? "Exiting…" : "Exit"}
            </button>
          )}
        </div>

        {error && (
          <p className="border-t border-rose-500/20 px-4 py-2 text-xs text-rose-600 dark:text-rose-400" role="alert">
            {error}
          </p>
        )}
      </article>

      {confirming && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => !exiting && setConfirming(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-foreground">Exit this position?</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {asset?.pair ?? order.symbol} · {isBuy ? "BUY" : "SELL"} · {pnlText(pnl, pnlPct)}
            </p>
            <p className="mt-2 text-sm text-foreground">
              This will close the position at the current live price. This can't be undone.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={exiting}
                className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await handleExit();
                  setConfirming(false);
                }}
                disabled={exiting}
                className="rounded-md bg-foreground px-3 py-1.5 text-sm font-bold text-background disabled:opacity-60"
              >
                {exiting ? "Exiting…" : "Confirm Exit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
```

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 3: Manual verification**

Open an open position on `/app/trading` or `/app/orders`, click "Exit". Confirm a modal appears with "Cancel"/"Confirm Exit" and clicking Cancel leaves the position open. Click Exit again and click "Confirm Exit" — confirm the position closes exactly as before (same `POST /api/trades/{id}/close` call, same success/error handling).

- [ ] **Step 4: Commit**

```bash
git add components/live-order-card.tsx
git commit -m "Require confirmation before exiting a trade"
```

---

## Task 9: Fix PnL showing 0 for open orders in Order History

**Files:**
- Modify: `app/app/settings/orders/page.tsx`

**Interfaces:**
- Consumes: `useLiveQuotes` (`hooks/use-live-quotes.ts`), `liveDisplayQuote` (`lib/markets.ts:128-149`), `usdToInr` (`lib/fund.ts:9-11`) — same functions `components/live-order-card.tsx:57-59` already uses correctly for open positions.

**Context:** `order.pnl` is a DB field that only gets set when a trade closes (`app/api/trades/[id]/close/route.ts:55`); it defaults to `0` in the schema (`lib/models.ts:114`) and is never updated while a trade is open. `app/app/settings/orders/page.tsx:31` reads this raw field directly into the CSV export, so every currently-open order exports `"0"` for PnL regardless of its real unrealized profit/loss. The live trading/orders pages don't have this bug because they render `LiveOrderCard`, which computes PnL live for open orders — this task applies that same computation here.

- [ ] **Step 1: Compute live PnL for open orders instead of reading the raw `pnl` field**

Replace `app/app/settings/orders/page.tsx` in full:

```tsx
"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { SettingsSubpage } from "@/components/settings-subpage";
import type { BookOrder } from "@/components/live-order-card";
import { useLiveQuotes } from "@/hooks/use-live-quotes";
import { liveDisplayQuote } from "@/lib/markets";
import { formatUsdFromInr, usdToInr } from "@/lib/fund";

export default function OrderHistorySettingsPage() {
  const { user } = useAuth();
  const quotes = useLiveQuotes(true);
  const [orders, setOrders] = useState<BookOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/trades", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { trades: [] }))
      .then((data) => setOrders(data.trades || []))
      .finally(() => setLoading(false));
  }, [user]);

  const pnlFor = (order: BookOrder): number => {
    if (order.status === "closed") return order.pnl ?? 0;
    const mark = liveDisplayQuote(order.symbol, quotes[order.symbol], 0).price;
    const livePnlUsd =
      (order.direction === "buy" ? mark - order.entryPrice : order.entryPrice - mark) * order.units;
    return usdToInr(livePnlUsd);
  };

  const downloadCsv = () => {
    const header = ["Symbol", "Side", "Amount", "Entry", "Status", "PnL", "Opened"];
    const rows = orders.map((order) => [
      order.symbol,
      order.direction,
      String(order.amount),
      String(order.entryPrice),
      order.status,
      String(pnlFor(order)),
      order.createdAt ? new Date(order.createdAt).toISOString() : "",
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "globlefx-order-history.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user) return null;

  const openCount = orders.filter((order) => order.status === "open").length;
  const closedCount = orders.filter((order) => order.status === "closed").length;

  return (
    <SettingsSubpage title="Order History" subtitle="Download Order History">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card px-4 py-4">
          <p className="text-xs text-muted-foreground">Open</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums">{openCount}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card px-4 py-4">
          <p className="text-xs text-muted-foreground">Closed</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums">{closedCount}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={downloadCsv}
        disabled={loading || orders.length === 0}
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#b38b1f,#d3a82f)] text-sm font-bold text-white disabled:opacity-50"
      >
        <Download size={16} />
        Download CSV
      </button>

      <div className="mt-5 space-y-2">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders to download yet.</p>
        ) : (
          orders.slice(0, 8).map((order) => {
            const pnl = pnlFor(order);
            return (
              <div
                key={order._id}
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold">{order.symbol}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {order.direction} · {order.status}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold tabular-nums">{formatUsdFromInr(order.amount)}</p>
                  <p
                    className={`text-xs font-semibold tabular-nums ${
                      pnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {pnl >= 0 ? "+" : "-"}
                    {formatUsdFromInr(Math.abs(pnl))}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </SettingsSubpage>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 3: Manual verification**

Open a trade, let a few seconds pass (so the live price has a chance to move), go to Settings → Order History. Confirm the open order now shows a non-zero, colored PnL next to its amount, and that "Download CSV" produces a PnL column matching what's on screen (not `0`) for open rows. Confirm closed orders still show their real realized PnL (unchanged).

- [ ] **Step 4: Commit**

```bash
git add app/app/settings/orders/page.tsx
git commit -m "Compute live PnL for open orders instead of reading the unset DB field"
```

---

## Task 10: Show the user's signup selfie as their profile photo

**Files:**
- Modify: `app/app/settings/profile/page.tsx`

**Interfaces:**
- Consumes: `GET /api/user/photo` from Task 3.

- [ ] **Step 1: Render an avatar backed by the new photo route, with an initials fallback**

Replace `app/app/settings/profile/page.tsx` in full:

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

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 3: Manual verification**

Log in as a user who signed up after Task 2 shipped (has a stored selfie). Open Settings → Profile. Confirm their selfie renders as a round avatar at the top. Log in as a user created before Task 2 (no `selfieImage`) and confirm the initials fallback renders instead of a broken image.

- [ ] **Step 4: Commit**

```bash
git add app/app/settings/profile/page.tsx
git commit -m "Show the user's signup selfie as their profile photo"
```

---

## Final Step: Full-repo lint + typecheck

- [ ] Run: `npm run typecheck && npm run lint`
Expected: both pass with no errors introduced by this plan (pre-existing warnings, if any, are out of scope).
