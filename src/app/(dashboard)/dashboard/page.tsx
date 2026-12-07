import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userName = session?.user?.name || "there";
  const firmId = (session?.user as any)?.firmId as string | undefined;
  const userRole = ((session?.user as any)?.role || "ADMIN") as string;
  const isClient = userRole === "CLIENT";

  let totalClients = 3;
  let pendingInvoices = 1;
  let totalVoiceNotes = 1;
  let openDocRequests = 2;

  if (firmId && !firmId.startsWith("demo-")) {
    try {
      const [cCount, iCount, vCount, dCount] = await Promise.all([
        prisma.client.count({ where: { firmId } }),
        prisma.invoice.count({
          where: { client: { firmId }, stagingStatus: "PENDING" },
        }),
        prisma.voiceNote.count({ where: { client: { firmId } } }),
        prisma.documentRequest.count({
          where: { client: { firmId }, status: { not: "VERIFIED" } },
        }),
      ]);
      totalClients = cCount;
      pendingInvoices = iCount;
      totalVoiceNotes = vCount;
      openDocRequests = dCount;
    } catch {
      // Retain demo summary counts when database is offline
    }
  }

  const stats = [
    {
      label: "Total Clients",
      value: String(totalClients),
      href: "/clients",
      bgColor: "bg-emerald-50",
      textColor: "text-emerald-800",
      iconColor: "text-emerald-700",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      label: "Pending Invoices",
      value: String(pendingInvoices),
      href: "/invoices",
      bgColor: "bg-amber-50",
      textColor: "text-amber-800",
      iconColor: "text-amber-600",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      ),
    },
    {
      label: "Voice Notes",
      value: String(totalVoiceNotes),
      href: "/voice-notes",
      bgColor: "bg-teal-50",
      textColor: "text-teal-800",
      iconColor: "text-teal-700",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
          <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
      ),
    },
    {
      label: "Open Doc Requests",
      value: String(openDocRequests),
      href: "/documents",
      bgColor: "bg-stone-100",
      textColor: "text-[#0B1518]",
      iconColor: "text-slate-700",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
  ];

  const quickActions = [
    {
      title: "Upload & Parse Invoice",
      desc: "Run Vision OCR on PDFs or receipt images and stage line items for approval.",
      href: "/invoices",
      cta: "Open Staging Queue",
      tag: "GPT-4o Vision",
    },
    {
      title: "Record Voice Consultation",
      desc: "Capture meeting audio and extract action items, tax notes, and billable hours.",
      href: "/voice-notes",
      cta: "Open Voice Studio",
      tag: "Groq Whisper",
    },
    {
      title: "Collect Client Documents",
      desc: "Send document requests, inspect client uploads, and verify tax packets.",
      href: "/documents",
      cta: "Open Document Portal",
      tag: "Compliance",
    },
    {
      title: "Ask Tax & Compliance Guide",
      desc: "Get instant entity-aware answers on 1099s, deadlines, and deductions.",
      href: "/tax-assistant",
      cta: "Launch Tax Assistant",
      tag: "IRS Reference",
    },
  ];

  const visibleStats = isClient
    ? stats.filter(
        (s) => s.label === "Pending Invoices" || s.label === "Open Doc Requests"
      )
    : stats;

  const visibleQuickActions = isClient
    ? quickActions.filter((a) => a.href !== "/voice-notes")
    : quickActions;

  return (
    <div className="space-y-8">
      {/* Executive Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E2DC] bg-obsidian-900 p-6 text-[#FAF9F6] shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
            {isClient ? "Client Portal" : "Practice Overview"}
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Welcome back, {userName}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            {isClient
              ? "Submit requested tax documents, upload receipts, and ask compliance questions."
              : "Review staged invoices, client document submissions, and consultation memos."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/invoices"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            {isClient ? "+ Upload Receipt" : "+ Upload Invoice"}
          </Link>
          {isClient ? (
            <Link
              href="/documents"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
            >
              View Doc Requests
            </Link>
          ) : (
            <Link
              href="/clients/new"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
            >
              + New Client
            </Link>
          )}
        </div>
      </div>

      {/* Stat cards grid */}
      <div
        className={`grid gap-4 sm:grid-cols-2 ${
          isClient ? "xl:grid-cols-2" : "xl:grid-cols-4"
        }`}
      >
        {visibleStats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)] transition-all hover:border-emerald-500/50 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {stat.label}
                </p>
                <p className={`mt-2 font-mono text-3xl font-bold tabular-nums ${stat.textColor}`}>
                  {stat.value}
                </p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bgColor} ${stat.iconColor}`}
              >
                {stat.icon}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Workflows */}
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">
          Core Workflows
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {visibleQuickActions.map((action) => (
            <Link
              key={action.title}
              href={action.href}
              className="group flex flex-col justify-between rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)] transition-all hover:border-emerald-600/50 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-bold text-[#0B1518] group-hover:text-emerald-800">
                    {action.title}
                  </h4>
                  <span className="rounded-full border border-[#E4E2DC] bg-[#F7F6F2] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {action.tag}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-500">{action.desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center text-xs font-semibold text-emerald-700">
                {action.cta} &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
