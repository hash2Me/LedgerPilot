import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { InteractivePreview } from "@/components/landing/interactive-preview";

const FEATURES = [
  {
    title: "AI Document Extraction & Staging",
    description:
      "Drag-and-drop PDFs, PNGs, or receipt photos. GPT-4o Vision extracts vendor, invoice #, tax, line items, and GL category into a human-in-the-loop staging queue.",
    badge: "Vision OCR",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    title: "Voice-to-Ledger Audit Memos",
    description:
      "Record client calls directly in the browser. Groq Whisper-large-v3 transcribes in sub-seconds and structures action items, IRS tax notes, and billable hours.",
    badge: "Whisper STT",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" />
      </svg>
    ),
  },
  {
    title: "Client Document Request Portal",
    description:
      "Stop chasing missing W-9s and bank statements over email. Track every client upload cleanly across Requested, Submitted, and CPA-Verified milestones.",
    badge: "Zero Chasing",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
      </svg>
    ),
  },
  {
    title: "Entity-Aware Tax FAQ Assistant",
    description:
      "Built-in tax & compliance guide tailored to LLC, S-Corp, C-Corp, and Sole Prop entities—answering 1099-NEC, Form 2553, and Section 179 questions 24/7.",
    badge: "Tax Guide",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
    ),
  },
  {
    title: "Multi-Role CPA & Client CRM",
    description:
      "Strict role separation across Firm Admins, Staff Accountants, and Client Portal users—tracking EINs, entity classifications, and assigned engagements.",
    badge: "RBAC + 3NF",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    title: "PostgreSQL Financial Precision",
    description:
      "Schema-first architecture with exact Decimal(12,2) accounting math, atomic Prisma transactions, Zod runtime contracts, and multi-tenant firm boundaries.",
    badge: "ACID Safe",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
  },
];

export default async function LandingPage() {
  const session = await getServerSession(authOptions);
  const isAuthenticated = Boolean(session?.user);

  return (
    <div className="min-h-screen bg-obsidian-950 text-[#FAF9F6] selection:bg-emerald-500 selection:text-white">
      {/* Sticky Navigation */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-obsidian-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-lg shadow-emerald-950/50">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                <path d="M8 10h8" />
                <path d="M8 14h4" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              LedgerPilot
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#features" className="hover:text-emerald-300 transition-colors">
              Platform
            </a>
            <a href="#workflow" className="hover:text-emerald-300 transition-colors">
              Workflow
            </a>
            <a href="#architecture" className="hover:text-emerald-300 transition-colors">
              Security &amp; Stack
            </a>
            <a href="#roadmap" className="hover:text-emerald-300 transition-colors">
              Roadmap
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition-all hover:bg-emerald-500"
              >
                Open Workspace &rarr;
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition-all hover:bg-emerald-500"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-ledger-grid pt-20 pb-24 sm:pt-28 sm:pb-32">
        {/* Ambient Wealth Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-44 -z-10 flex justify-center overflow-hidden blur-3xl"
        >
          <div className="h-[460px] w-[960px] rounded-full bg-gradient-to-tr from-emerald-600/25 via-teal-500/15 to-amber-400/15 opacity-80" />
        </div>

        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Editorial Ledger Intelligence for Modern CPA Practices
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:leading-[1.06]">
            Close client books in{" "}
            <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">
              minutes, not weeks.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Modern CPAs lose over 35% of their week chasing missing receipts,
            transcribing invoices, and summarizing phone updates.{" "}
            <strong className="font-semibold text-white">LedgerPilot</strong>{" "}
            turns messy client documents and voice calls into verified,
            audit-ready general ledger entries.
          </p>

          {/* Primary CTAs */}
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={isAuthenticated ? "/dashboard" : "/login"}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-emerald-950/60 transition-all hover:bg-emerald-500 hover:-translate-y-0.5 sm:w-auto"
            >
              {isAuthenticated ? "Enter CPA Workspace" : "Sign In to Workspace"}
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>

            <Link
              href="/register"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/10 sm:w-auto"
            >
              Create Firm Account
            </Link>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Instant interactive demo available on the sign-in screen (CPA Admin,
            Staff Accountant, and Client Portal views).
          </p>

          {/* Interactive 3-Tab Product Preview */}
          <InteractivePreview />
        </div>
      </section>

      {/* Metrics / Impact Strip */}
      <section className="border-y border-white/10 bg-obsidian-900/70 py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { value: "35%+", label: "CPA hours reclaimed from manual data entry" },
            { value: "GPT-4o", label: "Zero-shot vision extraction with Zod contracts" },
            { value: "Whisper v3", label: "Sub-second Groq speech-to-ledger memos" },
            { value: "3NF SQL", label: "Multi-tenant PostgreSQL + Prisma architecture" },
          ].map((stat) => (
            <div key={stat.label} className="text-center lg:text-left">
              <p className="font-mono text-2xl font-bold tracking-tight text-emerald-300 sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Complete Phase 1 Suite
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Built specifically for accounting workflows
            </h2>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              Every module is engineered around CPA review standards — combining
              AI speed with human-in-the-loop verification.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border border-white/10 bg-obsidian-900/70 p-6 transition-all hover:border-emerald-500/40 hover:bg-obsidian-900"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    {f.icon}
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                    {f.badge}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {f.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section
        id="workflow"
        className="border-y border-white/10 bg-obsidian-900/50 py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              How It Works
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              From raw chaos to approved ledger in 3 steps
            </h2>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Ingest Anywhere",
                desc: "Clients upload PDFs, receipts, or requested statements in the portal while accountants capture meeting voice memos in-browser.",
              },
              {
                step: "02",
                title: "AI Parses & Validates",
                desc: "Vision OCR and Groq Whisper convert unstructured files and speech into strict Zod-validated line items, tax notes, and action items.",
              },
              {
                step: "03",
                title: "Human Audit & Commit",
                desc: "CPAs inspect documents side-by-side against extracted fields, edit totals if needed, and approve entries directly into the ledger.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-white/10 bg-obsidian-950/90 p-7"
              >
                <span className="font-mono text-3xl font-extrabold text-emerald-400/90">
                  {item.step}
                </span>
                <h3 className="mt-4 text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security & Dual-Horizon Roadmap */}
      <section id="architecture" className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            {/* Security Card */}
            <div className="rounded-2xl border border-white/10 bg-obsidian-900/70 p-8">
              <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                Enterprise Architecture
              </span>
              <h3 className="mt-2 text-2xl font-bold text-white">
                Security, PII &amp; Relational Integrity
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Financial records contain EINs, SSNs, and sensitive banking
                statements. LedgerPilot is engineered from the ground up with:
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                  <span>
                    <strong className="text-white">Multi-Tenant Firm Isolation:</strong>{" "}
                    Every query is scoped by <code className="text-emerald-300">firmId</code>{" "}
                    and validated via NextAuth JWT sessions.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                  <span>
                    <strong className="text-white">Normalized 3NF PostgreSQL Schema:</strong>{" "}
                    7 relational models with ACID transactions and <code className="text-emerald-300">Decimal(12,2)</code>{" "}
                    precision.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                  <span>
                    <strong className="text-white">Human-in-the-Loop Safeguards:</strong>{" "}
                    AI extractions always land in <code className="text-amber-300">PENDING</code>{" "}
                    staging before CPA approval.
                  </span>
                </li>
              </ul>
            </div>

            {/* Dual-Horizon Roadmap */}
            <div
              id="roadmap"
              className="rounded-2xl border border-white/10 bg-obsidian-900/70 p-8"
            >
              <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                Dual-Horizon Vision
              </span>
              <h3 className="mt-2 text-2xl font-bold text-white">
                Phase 1 Live Today. Built for Scale.
              </h3>

              <div className="mt-6 space-y-5 text-sm">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-300">
                      Horizon 1 — Core MVP
                    </span>
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      COMPLETE
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">
                    Multi-role Auth &amp; CRM, AI Invoice OCR Staging, Groq
                    Whisper Voice Memos, Client Document Portal, and Entity Tax
                    Assistant.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-obsidian-950/90 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">
                      Horizon 2 — Commercial Scale
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                      NEXT
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Two-way QuickBooks &amp; Xero sync, CSV/OFX automated bank
                    reconciliation, scheduled document chasing, white-label firm
                    subdomains, and Stripe metering.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="pb-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600/20 via-teal-700/15 to-obsidian-900 p-10 text-center sm:p-14">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to explore the LedgerPilot workspace?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              Sign in with one click using our pre-configured CPA Partner, Staff
              Accountant, or Client Portal demo accounts.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href={isAuthenticated ? "/dashboard" : "/login"}
                className="w-full rounded-xl bg-emerald-600 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/60 transition-all hover:bg-emerald-500 sm:w-auto"
              >
                {isAuthenticated ? "Open Dashboard" : "Proceed to Login →"}
              </Link>
              <Link
                href="/register"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-8 py-3.5 text-sm font-semibold text-white transition-all hover:bg-white/10 sm:w-auto"
              >
                Register New Firm
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} LedgerPilot • Built with Next.js 15, Prisma &amp; PostgreSQL</p>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-emerald-300">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-emerald-300">
              Register
            </Link>
            <a
              href="https://github.com/hash2Me/LedgerPilot"
              target="_blank"
              rel="noreferrer"
              className="hover:text-emerald-300"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
