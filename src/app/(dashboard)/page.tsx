import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userName = session?.user?.name || "there";
  const firmId = (session?.user as any)?.firmId as string | undefined;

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
      bgColor: "bg-blue-50",
      textColor: "text-blue-700",
      iconColor: "text-blue-500",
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
      textColor: "text-amber-700",
      iconColor: "text-amber-500",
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
      bgColor: "bg-violet-50",
      textColor: "text-violet-700",
      iconColor: "text-violet-500",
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
      bgColor: "bg-emerald-50",
      textColor: "text-emerald-700",
      iconColor: "text-emerald-500",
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
      desc: "Run Vision OCR on PDFs or receipt images and stage line items.",
      href: "/invoices",
      cta: "Open Staging Queue",
    },
    {
      title: "Record Voice Consultation",
      desc: "Capture meeting audio and extract action items + billable hours.",
      href: "/voice-notes",
      cta: "Open Voice Studio",
    },
    {
      title: "Collect Client Documents",
      desc: "Send document requests, review uploads, and verify tax packets.",
      href: "/documents",
      cta: "Open Document Portal",
    },
    {
      title: "Ask Tax & Compliance Guide",
      desc: "Get instant entity-aware answers on 1099s, deadlines, and deductions.",
      href: "/tax-assistant",
      cta: "Launch Tax Assistant",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome banner */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Welcome back, {userName}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Here&apos;s an overview of your firm&apos;s accounting workflows and pending client items.
        </p>
      </div>

      {/* Stat cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>
                <p className={`mt-2 text-3xl font-bold ${stat.textColor}`}>
                  {stat.value}
                </p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-lg ${stat.bgColor} ${stat.iconColor}`}
              >
                {stat.icon}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Workflows */}
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
          Core Workflows
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {quickActions.map((action) => (
            <Link
              key={action.title}
              href={action.href}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-blue-400 hover:shadow-md"
            >
              <div>
                <h4 className="text-base font-semibold text-slate-900 group-hover:text-blue-700">
                  {action.title}
                </h4>
                <p className="mt-1 text-sm text-slate-500">{action.desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center text-xs font-semibold text-blue-600">
                {action.cta} &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
