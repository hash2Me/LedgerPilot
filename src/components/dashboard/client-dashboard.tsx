import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { resolveClientIdForUser } from "@/lib/client-scope";
import {
  StatCard,
  WorkflowActionCard,
  type DashboardStatItem,
  type DashboardWorkflowItem,
} from "./dashboard-shared";

interface ClientDashboardProps {
  userId: string;
  userName: string;
  userEmail: string;
  firmId: string;
}

export async function ClientDashboard({
  userId,
  userName,
  userEmail,
  firmId,
}: ClientDashboardProps) {
  const clientId = await resolveClientIdForUser({
    id: userId,
    email: userEmail,
    firmId,
    role: "CLIENT",
  });

  let companyName = "Nexus Dynamics LLC";
  let taxEntity = "S_CORP";
  let accountStatus = "ACTIVE";
  let advisorName = "Marcus Vance";
  let myPendingInvoices = 1;
  let myApprovedInvoices = 0;
  let myOpenDocRequests = 1;

  let recentDocs: Array<{
    id: string;
    title: string;
    status: string;
    dueDate: string | null;
  }> = [
    {
      id: "demo-dr-1",
      title: "2026 Q3 Payroll Summary & 1099 Contractor Roster",
      status: "REQUESTED",
      dueDate: "2026-12-15",
    },
  ];

  let recentInvoices: Array<{
    id: string;
    vendorName: string;
    totalAmount: string;
    stagingStatus: string;
  }> = [
    {
      id: "demo-inv-1",
      vendorName: "Amazon Web Services, Inc.",
      totalAmount: "$1,420.50",
      stagingStatus: "PENDING",
    },
  ];

  if (clientId && firmId && !firmId.startsWith("demo-")) {
    try {
      const [
        clientRecord,
        pendingCount,
        approvedCount,
        docCount,
        docsList,
        invList,
      ] = await Promise.all([
        prisma.client.findUnique({
          where: { id: clientId },
          include: {
            assignedUser: { select: { fullName: true } },
          },
        }),
        prisma.invoice.count({
          where: { clientId, stagingStatus: "PENDING" },
        }),
        prisma.invoice.count({
          where: { clientId, stagingStatus: "APPROVED" },
        }),
        prisma.documentRequest.count({
          where: { clientId, status: { not: "VERIFIED" } },
        }),
        prisma.documentRequest.findMany({
          where: { clientId },
          orderBy: [{ status: "asc" }, { createdAt: "desc" }],
          take: 4,
          select: { id: true, title: true, status: true, dueDate: true },
        }),
        prisma.invoice.findMany({
          where: { clientId },
          orderBy: { transactionDate: "desc" },
          take: 4,
          select: {
            id: true,
            vendorName: true,
            totalAmount: true,
            stagingStatus: true,
          },
        }),
      ]);

      if (clientRecord) {
        companyName = clientRecord.companyName;
        taxEntity = clientRecord.taxEntity;
        accountStatus = clientRecord.status;
        advisorName = clientRecord.assignedUser?.fullName || "Apex CPA Team";
      }
      myPendingInvoices = pendingCount;
      myApprovedInvoices = approvedCount;
      myOpenDocRequests = docCount;
      recentDocs = docsList.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.status,
        dueDate: d.dueDate ? d.dueDate.toISOString().slice(0, 10) : null,
      }));
      recentInvoices = invList.map((i) => ({
        id: i.id,
        vendorName: i.vendorName,
        totalAmount: `$${Number(i.totalAmount).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        stagingStatus: i.stagingStatus,
      }));
    } catch {
      // Retain demo client-scoped defaults when database is offline
    }
  }

  const clientStats: DashboardStatItem[] = [
    {
      label: "Action Required: Docs",
      value: String(myOpenDocRequests),
      href: "/documents",
      bgColor: "bg-amber-50",
      textColor: "text-amber-800",
      iconColor: "text-amber-600",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      label: "Receipts Under Review",
      value: String(myPendingInvoices),
      href: "/invoices",
      bgColor: "bg-teal-50",
      textColor: "text-teal-800",
      iconColor: "text-teal-700",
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
      label: "Approved Entries",
      value: String(myApprovedInvoices),
      href: "/invoices",
      bgColor: "bg-emerald-50",
      textColor: "text-emerald-800",
      iconColor: "text-emerald-700",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ),
    },
  ];

  const clientActions: DashboardWorkflowItem[] = [
    {
      title: "Upload Receipt or Invoice",
      desc: "Drag and drop PDFs or receipt photos for your CPA to categorize and book.",
      href: "/invoices",
      cta: "Upload & View My Receipts",
      tag: "AI Extraction",
    },
    {
      title: "Submit Requested Documents",
      desc: "Check open document requests from your accountant and upload tax files.",
      href: "/documents",
      cta: "Open Document Checklist",
      tag: "Tax Packet",
    },
    {
      title: "Ask Tax & Compliance Guide",
      desc: "Get instant answers on 1099s, filing deadlines, and deductible expenses.",
      href: "/tax-assistant",
      cta: "Launch Tax Assistant",
      tag: "24/7 Support",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Client Portal Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E2DC] bg-obsidian-900 p-6 text-[#FAF9F6] shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
              Client Portal
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-slate-200">
              {companyName} &middot; {taxEntity.replace("_", "-")} &middot;{" "}
              {accountStatus}
            </span>
          </div>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
            Welcome back, {userName}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Your dedicated advisor:{" "}
            <span className="font-medium text-white">{advisorName}</span>. Upload
            receipts or submit requested tax documents below.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/invoices"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            + Upload Receipt
          </Link>
          <Link
            href="/documents"
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
          >
            View Doc Requests
          </Link>
        </div>
      </div>

      {/* Action Required Banner when documents are pending */}
      {myOpenDocRequests > 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-amber-900">
              Action Required: {myOpenDocRequests} open document request
              {myOpenDocRequests === 1 ? "" : "s"} from your CPA
            </p>
            <p className="text-xs text-amber-800/80">
              Submit requested tax forms or bank statements to keep your books on schedule.
            </p>
          </div>
          <Link
            href="/documents"
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-700"
          >
            Upload Documents &rarr;
          </Link>
        </div>
      )}

      {/* Client-scoped stat cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {clientStats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      {/* Live Client Checklists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B1518]">
              Document Checklist
            </h3>
            <Link
              href="/documents"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Open Portal &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {recentDocs.map((doc) => (
              <Link
                key={doc.id}
                href="/documents"
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E2DC] bg-[#FAF9F6] p-3.5 transition-colors hover:border-emerald-500/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0B1518]">
                    {doc.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {doc.dueDate ? `Due ${doc.dueDate}` : "No due date"}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    doc.status === "VERIFIED"
                      ? "bg-emerald-50 text-emerald-700"
                      : doc.status === "SUBMITTED"
                      ? "bg-teal-50 text-teal-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {doc.status}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B1518]">
              Recent Receipts &amp; Invoices
            </h3>
            <Link
              href="/invoices"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View All &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {recentInvoices.map((inv) => (
              <Link
                key={inv.id}
                href={`/invoices/${inv.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E2DC] bg-[#FAF9F6] p-3.5 transition-colors hover:border-emerald-500/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0B1518]">
                    {inv.vendorName}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
                    {inv.totalAmount}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    inv.stagingStatus === "APPROVED"
                      ? "bg-emerald-50 text-emerald-700"
                      : inv.stagingStatus === "REJECTED"
                      ? "bg-rose-50 text-rose-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {inv.stagingStatus}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Client Portal Workflows */}
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">
          Your Portal Actions
        </h3>
        <div className="grid gap-4 md:grid-cols-3">
          {clientActions.map((action) => (
            <WorkflowActionCard key={action.title} action={action} />
          ))}
        </div>
      </div>
    </div>
  );
}
