import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveClientIdForUser, resolveScopedClientIds } from "@/lib/client-scope";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userName = session?.user?.name || "there";
  const userEmail = session?.user?.email || "";
  const userId = ((session?.user as any)?.id || "") as string;
  const firmId = ((session?.user as any)?.firmId || "") as string;
  const userRole = ((session?.user as any)?.role || "ADMIN") as string;
  const isClient = userRole === "CLIENT";

  if (isClient) {
    const clientId = await resolveClientIdForUser({
      id: userId,
      email: userEmail,
      firmId,
      role: userRole,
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
        const [clientRecord, pendingCount, approvedCount, docCount, docsList, invList] =
          await Promise.all([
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

    const clientStats = [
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

    const clientActions = [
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
                {companyName} &middot; {taxEntity.replace("_", "-")} &middot; {accountStatus}
              </span>
            </div>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
              Welcome back, {userName}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Your dedicated advisor: <span className="font-medium text-white">{advisorName}</span>. Upload receipts or submit requested tax documents below.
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

        {/* Client-scoped stat cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          {clientStats.map((stat) => (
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

        {/* Live Client Checklists */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B1518]">
                Document Checklist
              </h3>
              <Link href="/documents" className="text-xs font-semibold text-emerald-700 hover:underline">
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
                    <p className="truncate text-sm font-semibold text-[#0B1518]">{doc.title}</p>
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
              <Link href="/invoices" className="text-xs font-semibold text-emerald-700 hover:underline">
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
                    <p className="truncate text-sm font-semibold text-[#0B1518]">{inv.vendorName}</p>
                    <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">{inv.totalAmount}</p>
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

  // ──────────────────────────────────────────────
  // Staff Accountant Workstation View
  // ──────────────────────────────────────────────
  if (userRole === "ACCOUNTANT") {
    const assignedClientIds =
      (await resolveScopedClientIds({
        id: userId,
        email: userEmail,
        firmId,
        role: userRole,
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

    const accountantStats = [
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

    const accountantActions = [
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
              Manage your assigned client portfolio, approve staged ledger entries, and log billable consultation hours.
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
                      {client.pendingCount} pending invoice{client.pendingCount === 1 ? "" : "s"}
                    </span>{" "}
                    &middot;{" "}
                    <span className="font-medium text-slate-700">
                      {client.openDocCount} open doc{client.openDocCount === 1 ? "" : "s"}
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

  // ──────────────────────────────────────────────
  // Firm / Admin View
  // ──────────────────────────────────────────────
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
      const [cCount, iCount, vCount, dCount, pendingInvs, submittedDocs, staffList] =
        await Promise.all([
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
            Review staged invoices, client document submissions, and consultation memos across your firm.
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

      {/* Firm Activity & Team Workload */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)] lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B1518]">
              Pending Staging &amp; Verification Queue
            </h3>
            <Link href="/invoices" className="text-xs font-semibold text-emerald-700 hover:underline">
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
                  <p className="truncate text-sm font-semibold text-[#0B1518]">{item.title}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{item.subtitle}</p>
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
            <Link href="/settings" className="text-xs font-semibold text-emerald-700 hover:underline">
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
                  <p className="text-sm font-semibold text-[#0B1518]">{member.name}</p>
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
