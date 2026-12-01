"use client";

import { useState } from "react";

type TabId = "invoices" | "voice" | "documents";

const TABS: Array<{ id: TabId; label: string; tag: string }> = [
  { id: "invoices", label: "AI Invoice Staging", tag: "GPT-4o Vision" },
  { id: "voice", label: "Voice-to-Ledger", tag: "Groq Whisper" },
  { id: "documents", label: "Client Doc Portal", tag: "Compliance" },
];

export function InteractivePreview() {
  const [activeTab, setActiveTab] = useState<TabId>("invoices");

  return (
    <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-emerald-400/20 bg-obsidian-900/95 p-2 shadow-2xl shadow-black/70 backdrop-blur-xl">
      {/* Window Chrome + Tabs */}
      <div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 font-mono text-xs text-slate-400">
            app.ledgerpilot.ai / workspace
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                    : "bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] ${
                    active
                      ? "bg-emerald-500/50 text-emerald-50"
                      : "bg-white/10 text-slate-400"
                  }`}
                >
                  {tab.tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview Body */}
      <div className="rounded-xl bg-obsidian-950/90 p-5 sm:p-7 text-left">
        {activeTab === "invoices" && (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Left: Simulated Source Receipt */}
            <div className="lg:col-span-5 rounded-xl border border-white/10 bg-obsidian-900 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Source Upload (PDF)
                </span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  96% AI Confidence
                </span>
              </div>
              <div className="rounded-lg border border-dashed border-obsidian-700 bg-obsidian-950 p-4 font-mono text-xs text-slate-300 space-y-2 tabular-nums">
                <div className="flex justify-between text-slate-400">
                  <span>AMAZON WEB SERVICES</span>
                  <span>#INV-AWS-891</span>
                </div>
                <div className="border-t border-white/10 pt-2 space-y-1">
                  <div className="flex justify-between">
                    <span>EC2 Compute (us-east-1)</span>
                    <span>$850.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span>S3 Standard Storage</span>
                    <span>$250.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span>RDS Postgres Managed</span>
                    <span>$200.00</span>
                  </div>
                </div>
                <div className="border-t border-white/10 pt-2 flex justify-between font-bold text-emerald-300">
                  <span>TOTAL (incl. $120.50 tax)</span>
                  <span>$1,420.50</span>
                </div>
              </div>
            </div>

            {/* Right: Extracted Structured Staging Row */}
            <div className="lg:col-span-7 rounded-xl border border-white/10 bg-obsidian-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-[#FAF9F6]">
                    Human-in-the-Loop Ledger Staging
                  </h4>
                  <p className="text-xs text-slate-400">
                    Client: Nexus Dynamics LLC (S-Corp)
                  </p>
                </div>
                <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                  PENDING REVIEW
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-obsidian-950 p-2.5 border border-white/5">
                  <span className="text-slate-400 block">Vendor</span>
                  <span className="font-semibold text-white">Amazon Web Services</span>
                </div>
                <div className="rounded-lg bg-obsidian-950 p-2.5 border border-white/5">
                  <span className="text-slate-400 block">GL Category</span>
                  <span className="font-semibold text-teal-300">Software &amp; Cloud</span>
                </div>
                <div className="rounded-lg bg-obsidian-950 p-2.5 border border-white/5">
                  <span className="text-slate-400 block">Committed Total</span>
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    $1,420.50 USD
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-[11px] text-slate-400">
                  3 itemized lines validated via Zod schema
                </span>
                <div className="flex gap-2">
                  <span className="rounded-lg bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                    Reject
                  </span>
                  <span className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                    Approve &amp; Commit ✓
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "voice" && (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 rounded-xl border border-white/10 bg-obsidian-900 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Whisper-large-v3 Transcript
                </span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                  0.75 Billable Hrs
                </span>
              </div>
              <p className="rounded-lg bg-obsidian-950 p-3.5 text-xs leading-relaxed text-slate-300 border border-white/5">
                &ldquo;Met with Nexus Dynamics to review Q3 engineering spend. Roughly
                $45,000 qualifies under the Section 41 R&amp;D tax credit. We need sprint
                logs from the CTO before year-end and must issue their Q4 1040-ES
                estimated voucher.&rdquo;
              </p>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-white/10 bg-obsidian-900 p-5 space-y-3">
              <h4 className="text-sm font-semibold text-[#FAF9F6]">
                Structured Audit Memo &amp; Action Matrix
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-obsidian-950 p-3 border border-white/5">
                  <span className="text-slate-200">
                    Collect engineer sprint &amp; payroll logs for Form 6765
                  </span>
                  <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                    HIGH • CLIENT
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-obsidian-950 p-3 border border-white/5">
                  <span className="text-slate-200">
                    Prepare Q4 estimated tax payment voucher
                  </span>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    MEDIUM • CPA
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-amber-500/10 border border-amber-400/20 p-2.5 text-[11px] text-amber-200">
                IRS Note: Section 41 4-part test documentation required prior to March 15 S-Corp deadline.
              </div>
            </div>
          </div>
        )}

        {activeTab === "documents" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#FAF9F6]">
                Automated Client Document Checklist &amp; Verification
              </h4>
              <span className="text-xs text-emerald-400 font-medium">
                AES-256 Encrypted Portal
              </span>
            </div>
            <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-obsidian-900 text-xs">
              {[
                {
                  title: "2026 Q3 Payroll Summary & 1099 Roster",
                  client: "Nexus Dynamics LLC",
                  status: "REQUESTED",
                  badge: "bg-teal-500/20 text-teal-300 border border-teal-400/20",
                },
                {
                  title: "Silicon Valley Bank October Statement",
                  client: "Blue Harbor Logistics Inc",
                  status: "SUBMITTED",
                  badge: "bg-amber-500/20 text-amber-300 border border-amber-400/20",
                },
                {
                  title: "Signed Form W-9 & EIN Letter (CP 575)",
                  client: "Green Leaf Organics",
                  status: "VERIFIED",
                  badge: "bg-emerald-500/20 text-emerald-300 border border-emerald-400/20",
                },
              ].map((row) => (
                <div
                  key={row.title}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3"
                >
                  <div>
                    <p className="font-semibold text-white">{row.title}</p>
                    <p className="text-slate-400">{row.client}</p>
                  </div>
                  <span
                    className={`w-fit rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${row.badge}`}
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
