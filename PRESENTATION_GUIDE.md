# LedgerPilot: System Flow & Presentation Guide

This guide explains the **implemented code in `Web__Proj`**. It is intended as a study guide and presentation aid, not as a claim that every item in the project README is already production-ready. The separate `stanford-landing` folder is a different Vite site and is not part of LedgerPilot.

## 1. The project in one sentence

**LedgerPilot is a role-aware accounting-firm portal that organizes client records, turns uploaded invoices and recorded consultations into reviewable structured data, tracks document requests, and provides tax Q&A.**

The key design idea is **assistance with human review**: AI suggests extracted or summarized information; staff review it before treating invoice records as approved.

## 2. Big-picture architecture

```text
Browser (Next.js pages / React components)
        |
        | session cookie / fetch
        v
Next.js App Router
  ├─ Page routes: src/app/(auth), src/app/(dashboard)
  ├─ Middleware: authentication gate and a few page-level role redirects
  └─ API routes: src/app/api
        |
        ├─ getCurrentUser() reads the NextAuth session
        ├─ Zod validates request data
        ├─ Services hold reusable database/business operations
        └─ AI services call OpenAI/Groq when configured
        |
        v
Prisma ORM ── PostgreSQL
```

### Main technology choices

- **Next.js App Router + React** serves the landing page, authenticated workspace, and JSON endpoints in one application.
- **TypeScript** describes page data, service inputs, and API contracts.
- **NextAuth Credentials + JWT** authenticates email/password accounts and puts the user role and firm ID into the session.
- **Zod** checks incoming registration, client, invoice, document, voice-summary, and tax-assistant data at runtime.
- **Prisma** maps the relational models in `prisma/schema.prisma` to PostgreSQL.
- **OpenAI and Groq** are optional integrations for document extraction, speech transcription, structured voice summaries, and tax answers.
- **Tailwind CSS** supplies the styling; shared dashboard and UI components are in `src/components`.

The typical server-side request path is:

1. A page/component sends a request to `/api/...`.
2. The route retrieves the signed-in user using `getCurrentUser()`.
3. The route checks authentication and, where implemented, role or client scope.
4. Zod validates user-controlled input.
5. A service performs the Prisma query or calls an AI service.
6. The route returns the shared `{ success, data, error, ... }` response shape from `src/lib/api-response.ts`.

## 3. User roles and sign-in
j
The database has three roles:

| Role | Intended workspace |
|---|---|
| `ADMIN` | Firm-wide work, onboarding clients, and changing firm settings |
| `ACCOUNTANT` | Assigned-client portfolio, invoice review, document follow-up, and voice notes |
| `CLIENT` | Client-facing receipts, requested documents, and tax guidance |

### Registration flow

1. The registration page checks that name and firm are present, email looks valid, password has at least eight characters, and the password confirmation matches.
2. `POST /api/auth/register` repeats the important checks with Zod and checks that the email is unused.
3. The password is hashed with bcrypt (12 rounds); the plaintext password is not stored.
4. A URL-style firm slug is created.
5. A Prisma transaction creates the `Firm` and its first `ADMIN` user together. If either insert fails, the transaction does not leave only half of the account.
6. The user is redirected to login; registration does not automatically sign them in.

### Login flow

1. The login page calls NextAuth's credentials provider.
2. The provider looks up the email in `User` and compares the password with the stored bcrypt hash.
3. On success, the JWT callback stores `role` and `firmId`; the session callback exposes those plus the user ID to the application.
4. The user returns to the requested internal page (if one was requested) or `/dashboard`.

`src/middleware.ts` protects most non-public routes. The landing page, login/register pages, NextAuth endpoints, health endpoint, and static Next.js assets are excluded or explicitly allowed. Its page-level role redirects prevent a client from opening the firm client/voice-note pages and prevent an accountant from opening new-client onboarding. API routes also need their own checks; middleware alone is not the whole authorization policy.

## 4. Pages and navigation

The dashboard route group shares a layout containing the sidebar, header, and floating Tax Guide widget. The dashboard page is server-rendered and selects its summary view from the session role:

- **Admin:** firm-level client, pending invoice, voice memo, and open-document counts; recent work queue and team workload.
- **Accountant:** assigned clients, pending items, document follow-ups, and summed billable hours.
- **Client:** their mapped business, assigned advisor, documents needing attention, and their receipts.

The remaining main routes are:

| Page | Purpose |
|---|---|
| `/clients` | Search/filter the client roster; accountants see their assigned clients |
| `/clients/new` | Admin onboarding form |
| `/clients/[id]` | A client's recent invoices, requests, and voice memos |
| `/invoices` | Upload, filter, search, export, and review invoice staging records |
| `/invoices/[id]` | Inspect source file and edit extracted values/line items before status update |
| `/documents` | Create and manage client document requests, receive submissions, verify them |
| `/voice-notes` | Record a consultation, process it, and browse saved notes |
| `/tax-assistant` | Full-page tax question/answer interface |
| `/settings` | Profile, firm details/team, and integration health indicators |

The sidebar labels are adapted for roles (for example, “Staging Queue” for accountants and “My Receipts” for clients). The header also provides breadcrumb navigation, a user menu, and a Ctrl/Cmd+K quick-jump palette.

## 5. Data model: what is stored and how it relates

The Prisma schema is the source of truth for database structure.

```text
Firm 1 ─── * User
Firm 1 ─── * Client
User (accountant) 1 ─── * Client (assignedUser)
Client 1 ─── * Invoice 1 ─── * InvoiceItem
Client 1 ─── * VoiceNote * ─── 1 User
Client 1 ─── * DocumentRequest * ─── 1 User (requestedBy)
```

- **Firm** is the organization boundary and has a unique slug and billing tier.
- **User** belongs to a firm and has a role, email, name, and optional password hash.
- **Client** is a business engagement: firm, legal/tax entity type, optional EIN, status, and optional assigned accountant.
- **Invoice** belongs to a client and records uploader, vendor/date, subtotal/tax/total/currency/category, source-file data, AI metadata, and staging status.
- **InvoiceItem** stores line-level description, quantity, unit price, and amount. Amounts use Prisma decimal fields to avoid using floating-point values as the database representation for money.
- **VoiceNote** belongs to a client and user and stores audio data, transcript, JSON structured summary, and billable hours.
- **DocumentRequest** belongs to a client and requesting user and stores its status, due date, and optional submitted-file data.

Important enums include `ADMIN/ACCOUNTANT/CLIENT`, five tax entity types, three client states, invoice states (`PENDING/APPROVED/REJECTED`), and document states (`REQUESTED/SUBMITTED/VERIFIED`).

## 6. The four core business flows

### A. Invoice/receipt extraction and review

```text
Choose client + upload file
  → POST /api/invoices/upload
  → validate file type and 25 MB size limit
  → Base64 encode
  → AI extraction service
  → validate extracted JSON with Zod
  → create Invoice + InvoiceItems as PENDING
  → staff reviews/edits
  → save, approve, or reject
```

1. The invoices page uploads PDF, JPG, PNG, or WEBP; the server enforces the supported MIME types and 25 MB limit.
2. If the request has no client ID, the endpoint selects the firm's oldest client record.
3. The uploaded file is Base64 encoded. The AI extractor sends it to OpenAI vision when a usable `OPENAI_API_KEY` exists and checks the JSON response against `aiInvoiceExtractionSchema`.
4. Without a real key—or if that call/parse fails—the extractor returns **simulated data**. In the demo path, the filename influences which canned example is returned (coffee/meal, AWS/cloud, or default office supplies).
5. The invoice and its line items are created with status `PENDING`; AI confidence and original filename are kept in `aiRawResponse`.
6. The detail page shows the file next to the extracted values. The user can adjust the vendor, category, amounts, and line items. Changing quantity or unit price recalculates a line amount; line amounts recalculate the subtotal and total.
7. Saving/approving/rejecting calls `PATCH /api/invoices/[id]`. Updating line items is transactional: old items are replaced and the invoice fields/status are updated together.

**Meaning of “approve”:** it changes this invoice's staging status to `APPROVED`. There is no separate general-ledger/journal-entry model or QuickBooks/Xero posting implementation in the current schema. “Commit to ledger” is the product workflow language for approving the staged record.

**File-storage detail:** the route constructs a `data:<mime>;base64,...` URL and saves it in the invoice record. This is inline database data, not an S3/Supabase object-storage upload. The route accepts PDFs, but the live extractor uses the OpenAI image-URL content shape for the supplied MIME type; validate PDF behavior with the configured provider rather than promising production PDF OCR.

### B. Document request and fulfillment

```text
Staff creates REQUESTED item
  → client sees the checklist
  → client uploads file (PATCH)
  → status becomes SUBMITTED
  → staff inspects and marks VERIFIED (or reopens as REQUESTED)
```

Staff create a request through `POST /api/documents` with client, title, optional description, and due date. A request starts as `REQUESTED`. The client-side upload accepts PDF, PNG, JPG, WEBP, or CSV up to 25 MB; the API converts the bytes to a Base64 data URL, saves it as `submittedFileUrl`, and changes the state to `SUBMITTED`. Staff can then set `VERIFIED`; the UI also permits reopening it as `REQUESTED`.

The page provides status filters, search, due-soon/overdue labels, a verification progress bar, and a file preview. The current flow is an in-app workflow: it does not send an email/SMS notification, and uploaded files are not moved to object storage.

### C. Voice consultation to structured memo

```text
Browser microphone
  → MediaRecorder captures audio
  → POST /api/voice-notes/transcribe
  → Groq Whisper, then OpenAI Whisper, then demo transcript
  → LLM structures memo, or deterministic fallback
  → save VoiceNote and billable hours
```

1. The browser requests microphone permission and records with `MediaRecorder`; the user can preview or discard the recording.
2. The recording is uploaded with a selected client to the transcribe route.
3. Transcription tries Groq `whisper-large-v3`, then OpenAI `whisper-1`. If neither returns a usable transcript, the service supplies a fixed demonstration transcript.
4. A second call tries Groq Llama 3.3 70B, then OpenAI GPT-4o, to extract a summary, topics, action items, tax notes, and suggested billable minutes. Zod validates that structure. If those calls fail or are unconfigured, a deterministic example summary is used.
5. Suggested minutes are divided by 60 and stored as `billableHours`. The transcript, audio data URL, structured JSON, client, and recording user are persisted as a `VoiceNote`.

Action items are JSON inside `structuredSummary`; they are not separate task rows, assigned work items, or reminders in the database.

### D. Tax assistant

The full-page assistant and floating widget both send chat messages to `POST /api/tax-assistant`. The API validates a message (up to 2,000 characters), optional entity context, and a bounded conversation history. The service tries OpenAI first, Groq second, and returns a keyword-matched built-in knowledge-base answer if no usable live answer is produced. Responses contain an answer, referenced forms, suggested follow-up questions, and a `mode` of `live-ai` or `knowledge-base`.

The prompt restricts answers to US tax/accounting topics and asks the assistant not to guarantee tax savings; it also recommends confirming final tax positions with the CPA. Conversations are kept in the current page/widget state, not saved as chat history in PostgreSQL. The fallback is a collection of hard-coded topic responses—not a retrieval-augmented generation (RAG) system.

## 7. Other supporting behavior

- **Client CRM:** client search/filter/pagination is implemented in `ClientService`; client details include recent invoices, document requests, and voice notes. Admins can create clients; the current onboarding form does not choose an assigned accountant even though the schema/service support an assignment.
- **Settings:** `/api/firm` reads firm/team data and lets admins update firm name/slug. `/api/health` reports whether PostgreSQL can answer `SELECT 1`, whether auth secret/API keys are configured, and which AI/demo mode is selected.
- **API response conventions:** success routes normally return `{ success: true, data, meta? }`; failures return `{ success: false, error, details? }` with an HTTP status.
- **Demo seed:** `prisma/seed.ts` creates Apex Accounting Partners, three roles, three clients, example invoices, a voice note, and document requests. Re-running it deletes the existing firm with slug `apex-cpa` and its related records before recreating them.

## 8. Demo mode: how to explain it

Several services intentionally support a no-provider/no-database presentation mode:

- AI invoice extraction returns canned data if OpenAI is unavailable or errors.
- Voice processing returns a canned transcript/summary if the speech or LLM APIs are unavailable.
- Some GET endpoints return static demo records when database queries throw.
- The login provider has three hard-coded demo accounts as a fallback when a database lookup fails.
- Dashboard views include fallback counts and example queue data.

### Local run-through

From the `Web__Proj` directory:

```powershell
Copy-Item .env.example .env.local
# Edit .env.local: set DATABASE_URL, DIRECT_URL, and a private NEXTAUTH_SECRET.
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Open `http://localhost:3000`; `/api/health` reports whether PostgreSQL and the optional AI providers are available. OpenAI and Groq keys are optional for a demo because fallback paths exist. Supabase, storage-bucket, and encryption variables appear in the template, but the current application code does not implement Supabase authentication, object-storage uploads, or field encryption. Keep `.env.local` private and never show API keys during the presentation. Re-running `npm run db:seed` deletes and rebuilds the demo firm described below.

If the database is seeded, the demo users are:

| Role | Email | Demo password |
|---|---|---|
| Admin | `partner@apexcpa.com` | `Password123!` |
| Accountant | `accountant@apexcpa.com` | `Password123!` |
| Client | `alex@nexusdynamics.io` | `Password123!` |

Use these only for a local/class demo. The fallback accounts and seeded records are demonstration conveniences, not production identity management.

## 9. What is implemented vs. vision/marketing language

Be precise when presenting the system:

| The code implements | Do not claim as already implemented |
|---|---|
| Firm/user/client and accounting-workflow database models | A full double-entry general ledger or journal posting engine |
| Invoice extraction/staging with human approval | Guaranteed OCR accuracy or automatic posting to accounting platforms |
| Voice transcription/structured memo path with provider and demo fallbacks | Action-item task management, calendar reminders, or billing integrations |
| Request → submission → verification document status workflow | Email/SMS document chasing or cloud object-storage lifecycle |
| Optional OpenAI/Groq calls and a hard-coded tax answer fallback | RAG over authoritative tax sources or guaranteed tax advice |
| Firm IDs used in application-level Prisma query filters | Database-enforced PostgreSQL Row-Level Security (no RLS policies are defined in this project) |
| PostgreSQL and Prisma configuration | Implemented QuickBooks/Xero sync, bank reconciliation, Stripe billing, or white-label domains |

The README is useful for product vision and future roadmap, but some architecture language (RLS, S3/Supabase storage, RAG, audit logs, integrations) is broader than the checked-in implementation. In a presentation, frame LedgerPilot as a **semester MVP/prototype that demonstrates the end-to-end workflows**, with those items as production roadmap work.

## 10. Design limitations worth knowing before Q&A

These are not reasons the demo is unusable; they are important scope boundaries to describe honestly:

- Uploaded invoice and document bytes are stored as Base64 data URLs in database fields. This is simple for a prototype, but is not a scalable replacement for object storage.
- The invoice preview is rendered as an image element; accepting PDF at upload does not by itself provide a PDF viewer.
- The invoice detail form displays invoice number and transaction date as editable controls, but the current PATCH schema/service does not save those two fields.
- The invoice staging status is a workflow flag; no separate ledger posting or accounting-platform integration follows approval.
- Registration creates a firm and its first `ADMIN`; creating a client record does not provision or invite a `CLIENT` login. The seeded demo client is the available example client account.
- Client-to-user association is inferred by `resolveClientIdForUser` (email/company-name matching, then fallbacks) rather than an explicit client-portal membership relation in the schema.
- Role checks exist, but authorization rules are not uniformly centralized across every API operation. The system should be described as a prototype rather than a completed security/compliance platform.
- The README mentions encrypted storage, PII masking, immutable audit trails, and RLS; these are not demonstrated by the current application code/schema.

## 11. Suggested short presentation script

> “LedgerPilot is a Next.js and PostgreSQL prototype for accounting firms. It brings the firm and client portal into one application, with roles for administrators, accountants, and clients. The core workflow is not to blindly trust AI: when a receipt is uploaded, the system extracts structured fields and line items, stores them as pending, and gives staff a review screen before approval. A second workflow converts consultation audio into a transcript and structured notes with billable-time estimates. The document portal tracks requested, submitted, and verified states, while the Tax Guide combines optional AI providers with a deterministic fallback. Prisma defines the relationships and Zod checks data at runtime. The current version demonstrates these flows; production storage, stronger authorization, actual ledger posting, RLS, and accounting integrations are roadmap items.”

### A simple walkthrough order

1. Start on the landing page and explain the accounting problem.
2. Sign in as an admin and point out the firm-level dashboard and client roster.
3. Open an invoice and explain extraction → pending staging → human review → approval/rejection.
4. Show the document status lifecycle and explain that upload submission is not the same as verification.
5. Show a voice memo and explain transcription, structured summary, action items, and billable-hour estimate.
6. Ask the Tax Guide a question and note whether it is in live-AI or knowledge-base mode.
7. Close with the prototype boundaries and the roadmap.

## 12. Likely professor questions

**Why use a staging status instead of writing an invoice straight to the ledger?**  
AI extraction can be wrong. `PENDING` keeps the record reviewable; a human can correct values and then mark it `APPROVED` or `REJECTED`.

**How do you avoid password storage in plaintext?**  
Registration hashes passwords with bcrypt. Sign-in compares the submitted password with the stored hash.

**How are firms separated?**  
Users carry `firmId`, and service queries commonly constrain results through the client’s firm. The current project does not define PostgreSQL RLS policies, so do not describe isolation as database-enforced RLS.

**What if the AI API key is missing?**  
The app has canned/demo extraction and answer paths so the workflows can still be demonstrated. The settings health panel indicates whether a live provider is configured.

**Does approval create a journal entry or sync with QuickBooks?**  
No. In this version it updates the invoice's `stagingStatus`; there is no ledger-entry model or QuickBooks/Xero sync.

**What would you improve next?**  
Move file bytes to private object storage, associate client users explicitly with client records, centralize and test API authorization, support PDF processing explicitly, persist audit events, and implement actual ledger/export integrations.

## 13. Useful source map

- `prisma/schema.prisma` — enums, entities, relations, and database constraints
- `prisma/seed.ts` — repeatable demo data setup
- `src/middleware.ts` — route authentication and page-level role redirects
- `src/lib/auth.ts`, `src/lib/session.ts` — credentials, JWT, session access
- `src/lib/client-scope.ts` — role/client visibility resolution
- `src/lib/validations/` — Zod request and AI-output schemas
- `src/lib/services/` — client, invoice, document, voice, and tax business logic
- `src/app/api/` — HTTP endpoints and request/response behavior
- `src/app/(dashboard)/` — authenticated workspace pages
- `src/components/dashboard/` — shared navigation and Tax Guide widget
- `src/app/api/health/route.ts` — integration readiness diagnostics

