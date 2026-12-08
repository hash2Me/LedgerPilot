import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { resolveScopedClientIds } from "@/lib/client-scope";
import {
  StatCard,
  WorkflowActionCard,
  type DashboardStatItem,
  type DashboardWorkflowItem,
} from "./dashboard-shared";

interface AccountantDashboardProps {
  userId: string;
  userName: string;
  userEmail: string;
  firmId: string;
}

export async function AccountantDashboard({
  userId,
  userName,
  userEmail,
  firmId,
}: AccountantDashboardProps) {
  const assignedClientIds =
    (await resolveScopedClientIds({
      id: userId,
      email: userEmail,
      firmId,
      role: "ACCOUNTANT",
    })) || [];

  let assignedClients: Array<{
    id: string;
    companyName: string;
    taxEntity: string;
    status: string;
    pendingCount: number;
    openDocCount: number;
  }> = [
    {
      id: "c-1",
      companyName: "Nexus Dynamics LLC",
      taxEntity: "S_CORP",
      status: "ACTIVE",
      pendingCount: 1,
      openDocCount: 1,
    },
    {
      id: "c-3",
      companyName: "Green Leaf Organics",
      taxEntity: "SOLE_PROP",
      status: "ONBOARDING",
      pendingCount: 0,
      openDocCount: 0,
    },
  ];
  let myStagingCount = 1;
  let myDocFollowUps = 1;
  let myBillableHours = 0.75;

  if (firmId && !firmId.startsWith("demo-")) {
    try {
      const [clientsList, invCount, docCount, voiceAgg] = await Promise.all([
        prisma.client.findMany({
          where: { firmId, assignedUserId: userId },
          select: {
            id: true,
            companyName: true,
            taxEntity: true,
            status: true,
            invoices: {
              where: { stagingStatus: "PENDING" },
              select: { id: true },
            },
            documentRequests: {
              where: { status: { not: "VERIFIED" } },
              select: { id: true },
            },
          },
          orderBy: { companyName: "asc" },
        }),
        prisma.invoice.count({
          where: {
            clientId: { in: assignedClientIds },
            stagingStatus: "PENDING",
          },
        }),
        prisma.documentRequest.count({
          where: {
            clientId: { in: assignedClientIds },
            status: { not: "VERIFIED" },
          },
        }),
        prisma.voiceNote.aggregate({
          where: { clientId: { in: assignedClientIds } },
          _sum: { billableHours: true },
        }),
      ]);

      assignedClients = clientsList.map((c) => ({
        id: c.id,
        companyName: c.companyName,
        taxEntity: c.taxEntity,
        status: c.status,
        pendingCount: c.invoices.length,
        openDocCount: c.documentRequests.length,
      }));
      myStagingCount = invCount;
      myDocFollowUps = docCount;
      myBillableHours = Number(voiceAgg._sum.billableHours || 0);
    } catch {
      // Retain demo accountant-scoped metrics when database is offline
    }
  }

  const accountantStats: DashboardStatItem[] = [
    {
      label: "My Assigned Clients",
      value: String(assignedClients.length),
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
      label: "My Staging Queue",
      value: String(myStagingCount),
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
      label: "Doc Follow-ups",
      value: String(myDocFollowUps),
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
    {
      label: "Billable Hours",
      value: `${myBillableHours.toFixed(2)}h`,
      href: "/voice-notes",
      bgColor: "bg-teal-50",
      textColor: "text-teal-800",
      iconColor: "text-teal-700",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
  ];

  const accountantActions: DashboardWorkflowItem[] = [
    {
      title: "Review Staging Queue",
      desc: "Verify AI-extracted vendor totals, tax amounts, and GL categories for your clients.",
      href: "/invoices",
      cta: "Open Staging Queue",
      tag: "Bookkeeping",
    },
    {
      title: "Log Consultation Memo",
      desc: "Record post-call audit notes and automatically tag billable hours to a client.",
      href: "/voice-notes",
      cta: "Open Voice Studio",
      tag: "Groq Whisper",
    },
    {
      title: "Chase Missing Documents",
      desc: "Send W-9, payroll, or bank statement requests and verify client uploads.",
      href: "/documents",
      cta: "Manage Requests",
      tag: "Compliance",
    },
    {
      title: "Tax & Entity Reference",
      desc: "Check S-Corp, C-Corp, and Sole Prop deduction rules and filing deadlines.",
      href: "/tax-assistant",
      cta: "Launch Tax Assistant",
      tag: "IRS Reference",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Accountant Workstation Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E2DC] bg-obsidian-900 p-6 text-[#FAF9F6] shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
            Accountant Workstation
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Welcome back, {userName}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Manage your assigned client portfolio, approve staged ledger entries,
            and log billable consultation hours.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/invoices"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            Review Staging Queue
          </Link>
          <Link
            href="/voice-notes"
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
          >
            + Log Voice Memo
          </Link>
        </div>
      </div>

      {/* Accountant-scoped KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {accountantStats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      {/* Assigned Client Portfolio */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">
            My Assigned Portfolio
          </h3>
          <Link
            href="/clients"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            View All Assigned &rarr;
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {assignedClients.map((client) => (
            <Link
              key={client.id}
              href={`/clients/${client.id}`}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#E4E2DC] bg-white p-5 shadow-[0_1px_3px_rgba(11,21,24,0.04)] transition-all hover:border-emerald-600/50 hover:shadow-md"
            >
              <div>
                <p className="font-bold text-[#0B1518]">{client.companyName}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {client.taxEntity.replace("_", "-")} &middot;{" "}
                  <span className="font-medium text-amber-700">
                    {client.pendingCount} pending invoice
                    {client.pendingCount === 1 ? "" : "s"}
                  </span>{" "}
                  &middot;{" "}
                  <span className="font-medium text-slate-700">
                    {client.openDocCount} open doc
                    {client.openDocCount === 1 ? "" : "s"}
                  </span>
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  client.status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {client.status}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Accountant Workflows */}
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">
          Daily Bookkeeping Workflows
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {accountantActions.map((action) => (
            <WorkflowActionCard key={action.title} action={action} />
          ))}
        </div>
      </div>
    </div>
  );
}
