import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  StatCard,
  WorkflowActionCard,
  type DashboardStatItem,
  type DashboardWorkflowItem,
} from "./dashboard-shared";

interface AdminDashboardProps {
  userName: string;
  firmId: string;
}

export async function AdminDashboard({
  userName,
  firmId,
}: AdminDashboardProps) {
  let totalClients = 3;
  let pendingInvoices = 1;
  let totalVoiceNotes = 1;
  let openDocRequests = 2;

  let firmQueue: Array<{
    id: string;
    title: string;
    subtitle: string;
    status: string;
    href: string;
  }> = [
    {
      id: "demo-inv-1",
      title: "Amazon Web Services, Inc. — $1,420.50",
      subtitle: "Nexus Dynamics LLC · Staged Invoice",
      status: "PENDING",
      href: "/invoices/demo-inv-1",
    },
    {
      id: "demo-dr-2",
      title: "Silicon Valley Bank October Statement",
      subtitle: "Blue Harbor Logistics Inc · Needs CPA Verification",
      status: "SUBMITTED",
      href: "/documents",
    },
  ];

  let teamWorkload = [
    { name: "Marcus Vance", role: "Staff Accountant", clients: 2 },
    { name: "Sarah Jenkins, CPA", role: "Managing Partner", clients: 1 },
  ];

  if (firmId && !firmId.startsWith("demo-")) {
    try {
      const [
        cCount,
        iCount,
        vCount,
        dCount,
        pendingInvs,
        submittedDocs,
        staffList,
      ] = await Promise.all([
        prisma.client.count({ where: { firmId } }),
        prisma.invoice.count({
          where: { client: { firmId }, stagingStatus: "PENDING" },
        }),
        prisma.voiceNote.count({ where: { client: { firmId } } }),
        prisma.documentRequest.count({
          where: { client: { firmId }, status: { not: "VERIFIED" } },
        }),
        prisma.invoice.findMany({
          where: { client: { firmId }, stagingStatus: "PENDING" },
          take: 3,
          orderBy: { createdAt: "desc" },
          include: { client: { select: { companyName: true } } },
        }),
        prisma.documentRequest.findMany({
          where: { client: { firmId }, status: { not: "VERIFIED" } },
          take: 3,
          orderBy: { createdAt: "desc" },
          include: { client: { select: { companyName: true } } },
        }),
        prisma.user.findMany({
          where: { firmId, role: { in: ["ADMIN", "ACCOUNTANT"] } },
          select: {
            fullName: true,
            role: true,
            _count: { select: { assignedClients: true } },
          },
        }),
      ]);
      totalClients = cCount;
      pendingInvoices = iCount;
      totalVoiceNotes = vCount;
      openDocRequests = dCount;

      firmQueue = [
        ...pendingInvs.map((inv) => ({
          id: inv.id,
          title: `${inv.vendorName} — $${Number(inv.totalAmount).toFixed(2)}`,
          subtitle: `${inv.client.companyName} · Staged Invoice`,
          status: inv.stagingStatus,
          href: `/invoices/${inv.id}`,
        })),
        ...submittedDocs.map((doc) => ({
          id: doc.id,
          title: doc.title,
          subtitle: `${doc.client.companyName} · Document Request`,
          status: doc.status,
          href: "/documents",
        })),
      ].slice(0, 4);

      if (staffList.length > 0) {
        teamWorkload = staffList.map((u) => ({
          name: u.fullName,
          role: u.role === "ADMIN" ? "Managing Partner" : "Staff Accountant",
          clients: u._count.assignedClients,
        }));
      }
    } catch {
      // Retain demo summary counts when database is offline
    }
  }

  const stats: DashboardStatItem[] = [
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

  const quickActions: DashboardWorkflowItem[] = [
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

  return (
    <div className="space-y-8">
      {/* Executive Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E2DC] bg-obsidian-900 p-6 text-[#FAF9F6] shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
            Practice Overview
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Welcome back, {userName}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Review staged invoices, client document submissions, and consultation
            memos across your firm.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/invoices"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            + Upload Invoice
          </Link>
          <Link
            href="/clients/new"
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
          >
            + New Client
          </Link>
        </div>
      </div>

      {/* Stat cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      {/* Firm Activity & Team Workload */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)] lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B1518]">
              Pending Staging &amp; Verification Queue
            </h3>
            <Link
              href="/invoices"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Open Queue &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {firmQueue.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E2DC] bg-[#FAF9F6] p-3.5 transition-colors hover:border-emerald-500/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0B1518]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {item.subtitle}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  {item.status}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B1518]">Team Workload</h3>
            <Link
              href="/settings"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Firm Roster &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {teamWorkload.map((member) => (
              <div
                key={member.name}
                className="flex items-center justify-between rounded-xl border border-[#E4E2DC] bg-[#FAF9F6] px-3.5 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0B1518]">
                    {member.name}
                  </p>
                  <p className="text-xs text-slate-500">{member.role}</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-800">
                  {member.clients} client{member.clients === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Workflows */}
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">
          Core Workflows
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {quickActions.map((action) => (
            <WorkflowActionCard key={action.title} action={action} />
          ))}
        </div>
      </div>
    </div>
  );
}
