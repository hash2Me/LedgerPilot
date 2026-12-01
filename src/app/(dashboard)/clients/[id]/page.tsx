"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface ClientWorkspace {
  id: string;
  companyName: string;
  taxEntity: string;
  einTaxId: string | null;
  status: "ACTIVE" | "ONBOARDING" | "ARCHIVED";
  createdAt: string;
  assignedUser?: {
    fullName: string;
    email: string;
  } | null;
  invoices?: Array<{
    id: string;
    vendorName: string;
    totalAmount: number | string;
    stagingStatus: "PENDING" | "APPROVED" | "REJECTED";
    transactionDate: string;
  }>;
  documentRequests?: Array<{
    id: string;
    title: string;
    status: "REQUESTED" | "SUBMITTED" | "VERIFIED";
    dueDate: string | null;
  }>;
  voiceNotes?: Array<{
    id: string;
    transcription: string | null;
    billableHours: number | string | null;
    createdAt: string;
  }>;
}

export default function ClientWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [client, setClient] = useState<ClientWorkspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/clients/${id}`);
        if (res.ok) {
          const json = await res.json();
          setClient(json.data);
        }
      } catch (err) {
        console.error("Failed to load client workspace:", err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-700 border-t-transparent" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="py-12 text-center">
        <p className="text-slate-600">Client not found.</p>
        <Link href="/clients" className="mt-3 inline-block text-sm text-emerald-700 underline">
          &larr; Back to Clients
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/clients"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0B1518] mb-2"
          >
            &larr; Back to Clients
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-[#0B1518]">{client.companyName}</h1>
            <Badge
              variant={
                client.status === "ACTIVE"
                  ? "success"
                  : client.status === "ONBOARDING"
                  ? "warning"
                  : "default"
              }
            >
              {client.status}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Entity: <strong className="text-slate-700">{client.taxEntity}</strong>
            {client.einTaxId ? ` • EIN ${client.einTaxId}` : ""}
            {client.assignedUser ? ` • CPA: ${client.assignedUser.fullName}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/invoices"
            className="rounded-lg border border-[#DFDDD4] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[#FAF9F6]"
          >
            Upload Invoice
          </Link>
          <Link
            href="/documents"
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Manage Document Requests
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Recent Invoices" description="Extracted receipts & staging queue">
          {client.invoices && client.invoices.length > 0 ? (
            <div className="space-y-3">
              {client.invoices.map((inv) => (
                <Link
                  key={inv.id}
                  href={`/invoices/${inv.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-xs hover:bg-[#FAF9F6]"
                >
                  <div>
                    <p className="font-semibold text-slate-800">{inv.vendorName}</p>
                    <p className="text-slate-400">
                      ${Number(inv.totalAmount).toFixed(2)}
                    </p>
                  </div>
                  <Badge
                    variant={
                      inv.stagingStatus === "APPROVED"
                        ? "success"
                        : inv.stagingStatus === "REJECTED"
                        ? "danger"
                        : "warning"
                    }
                  >
                    {inv.stagingStatus}
                  </Badge>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No invoices logged for this client yet.</p>
          )}
        </Card>

        <Card title="Document Requests" description="Client compliance checklist">
          {client.documentRequests && client.documentRequests.length > 0 ? (
            <div className="space-y-3">
              {client.documentRequests.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-xs"
                >
                  <span className="font-medium text-slate-800">{doc.title}</span>
                  <Badge
                    variant={
                      doc.status === "VERIFIED"
                        ? "success"
                        : doc.status === "SUBMITTED"
                        ? "warning"
                        : "info"
                    }
                  >
                    {doc.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No open document requests.</p>
          )}
        </Card>

        <Card title="Consultation Voice Memos" description="Recent audit notes & billable hours">
          {client.voiceNotes && client.voiceNotes.length > 0 ? (
            <div className="space-y-3">
              {client.voiceNotes.map((vn) => (
                <div
                  key={vn.id}
                  className="rounded-lg border border-slate-100 p-2.5 text-xs space-y-1"
                >
                  <p className="text-slate-700 line-clamp-2">
                    {vn.transcription || "Audio memo"}
                  </p>
                  <p className="text-slate-400">
                    {Number(vn.billableHours || 0).toFixed(2)} hrs •{" "}
                    {new Date(vn.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No voice memos recorded yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
