"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { TableSkeleton } from "@/components/ui/skeleton";

interface ClientRecord {
  id: string;
  companyName: string;
  taxEntity: "LLC" | "S_CORP" | "C_CORP" | "SOLE_PROP" | "PARTNERSHIP";
  einTaxId: string | null;
  status: "ACTIVE" | "ONBOARDING" | "ARCHIVED";
  createdAt: string;
  assignedUser?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  _count?: {
    invoices: number;
    voiceNotes: number;
    documentRequests: number;
  };
}

const statusVariant = {
  ACTIVE: "success",
  ONBOARDING: "warning",
  ARCHIVED: "default",
} as const;

const entityLabel: Record<string, string> = {
  LLC: "LLC",
  S_CORP: "S-Corp",
  C_CORP: "C-Corp",
  SOLE_PROP: "Sole Prop",
  PARTNERSHIP: "Partnership",
};

export default function ClientsPage() {
  const { data: session } = useSession();
  const userRole = ((session?.user as any)?.role || "ADMIN") as string;
  const isAdmin = userRole === "ADMIN";

  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");

  useEffect(() => {
    async function loadClients() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (statusFilter) params.set("status", statusFilter);
        if (entityFilter) params.set("taxEntity", entityFilter);

        const res = await fetch(`/api/clients?${params.toString()}`);
        if (res.ok) {
          const json = await res.json();
          setClients(json.data || []);
        }
      } catch (err) {
        console.error("Failed to load clients:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadClients();
  }, [search, statusFilter, entityFilter]);

  const filtered = clients.filter((c) => {
    const matchesSearch =
      !search ||
      c.companyName.toLowerCase().includes(search.toLowerCase()) ||
      (c.einTaxId && c.einTaxId.includes(search));
    const matchesStatus = !statusFilter || c.status === statusFilter;
    const matchesEntity = !entityFilter || c.taxEntity === entityFilter;
    return matchesSearch && matchesStatus && matchesEntity;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1518]">
            {isAdmin ? "Clients" : "My Assigned Clients"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? "Manage your firm's client roster, tax entity types, and engagement status."
              : "View and manage the client engagements assigned to you."}
          </p>
        </div>
        {isAdmin && (
          <Link
            href="/clients/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Client
          </Link>
        )}
      </div>

      {/* Search / Filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company name or EIN…"
            className="w-full rounded-lg border border-[#DFDDD4] bg-white py-2 pl-10 pr-4 text-sm text-[#0B1518] placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#DFDDD4] bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="ONBOARDING">Onboarding</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="rounded-lg border border-[#DFDDD4] bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        >
          <option value="">All Entities</option>
          <option value="LLC">LLC</option>
          <option value="S_CORP">S-Corp</option>
          <option value="C_CORP">C-Corp</option>
          <option value="SOLE_PROP">Sole Prop</option>
          <option value="PARTNERSHIP">Partnership</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E4E2DC] bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-[#FAF9F6]">
            <tr>
              {["Company Name", "Tax Entity", "Status", "Assigned Accountant", "Activity", "Actions"].map(
                (h) => (
                  <th
                    key={h}
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-0">
                  <TableSkeleton rows={4} />
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-400">
                  No clients match your search criteria.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="text-sm font-semibold text-[#0B1518]">{c.companyName}</div>
                    {c.einTaxId && (
                      <div className="text-xs text-slate-400 font-mono">EIN {c.einTaxId}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                    {entityLabel[c.taxEntity] || c.taxEntity}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <Badge variant={statusVariant[c.status]}>{c.status}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                    {c.assignedUser?.fullName || "Unassigned"}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                    {c._count
                      ? `${c._count.invoices} inv • ${c._count.documentRequests} docs`
                      : new Date(c.createdAt).toLocaleDateString()}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <Link
                      href={`/clients/${c.id}`}
                      className="rounded-md border border-[#E4E2DC] px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition-colors"
                    >
                      Open Workspace &rarr;
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
