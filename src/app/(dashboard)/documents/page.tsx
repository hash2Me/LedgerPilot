"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/skeleton";

interface DocumentRequestRecord {
  id: string;
  clientId: string;
  title: string;
  description: string | null;
  status: "REQUESTED" | "SUBMITTED" | "VERIFIED";
  dueDate: string | null;
  submittedFileUrl: string | null;
  createdAt: string;
  client?: {
    id: string;
    companyName: string;
    taxEntity: string;
  };
  requestedBy?: {
    id: string;
    fullName: string;
    email: string;
  };
}

interface ClientOption {
  id: string;
  companyName: string;
  taxEntity: string;
}

const statusVariant = {
  REQUESTED: "info",
  SUBMITTED: "warning",
  VERIFIED: "success",
} as const;

export default function DocumentsPage() {
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role || "ADMIN";

  const [requests, setRequests] = useState<DocumentRequestRecord[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ALL" | "REQUESTED" | "SUBMITTED" | "VERIFIED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Create Request Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newClientId, setNewClientId] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Upload Target + Preview Modal
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [previewReq, setPreviewReq] = useState<DocumentRequestRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetIdRef = useRef<string | null>(null);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const [docsRes, clientsRes] = await Promise.all([
          fetch("/api/documents"),
          fetch("/api/clients"),
        ]);

        if (docsRes.ok) {
          const docsJson = await docsRes.json();
          setRequests(docsJson.data || []);
        }

        if (clientsRes.ok) {
          const clientsJson = await clientsRes.json();
          const list: ClientOption[] = clientsJson.data || [];
          setClients(list);
          if (list.length > 0) {
            setNewClientId(list[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load document requests:", err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  // Create new document request
  async function handleCreateRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newClientId) return;

    setIsCreating(true);
    setBanner(null);

    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: newClientId,
          title: newTitle.trim(),
          description: newDescription.trim() || null,
          dueDate: newDueDate || null,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to create document request");
      }

      setRequests((prev) => [json.data, ...prev]);
      setBanner({
        type: "success",
        text: `Document request "${json.data.title}" sent to client.`,
      });
      setShowCreateModal(false);
      setNewTitle("");
      setNewDescription("");
      setNewDueDate("");
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setIsCreating(false);
    }
  }

  // Trigger file picker for client upload fulfillment
  function triggerFileUpload(requestId: string) {
    uploadTargetIdRef.current = requestId;
    fileInputRef.current?.click();
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const targetId = uploadTargetIdRef.current;
    if (!file || !targetId) return;

    setUploadingId(targetId);
    setBanner(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/documents/${targetId}`, {
        method: "PATCH",
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to upload document");
      }

      setRequests((prev) =>
        prev.map((r) =>
          r.id === targetId
            ? {
                ...r,
                status: "SUBMITTED",
                submittedFileUrl: json.data?.submittedFileUrl || `uploaded://${file.name}`,
              }
            : r
        )
      );

      setBanner({
        type: "success",
        text: `Uploaded "${file.name}" — status updated to SUBMITTED for CPA verification.`,
      });
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setUploadingId(null);
      uploadTargetIdRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  // Update status (Verify or Re-request)
  async function handleStatusChange(
    id: string,
    status: "VERIFIED" | "REQUESTED"
  ) {
    setBanner(null);
    try {
      const res = await fetch(`/api/documents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update request status");
      }

      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );

      if (previewReq?.id === id) {
        setPreviewReq((prev) => (prev ? { ...prev, status } : null));
      }

      setBanner({
        type: "success",
        text:
          status === "VERIFIED"
            ? "Document marked as VERIFIED in client audit trail."
            : "Document reopened as REQUESTED for client resubmission.",
      });
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  }

  const filteredRequests = requests.filter((r) => {
    const matchesTab = activeTab === "ALL" || r.status === activeTab;
    const matchesSearch =
      !searchQuery ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.client?.companyName || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const requestedCount = requests.filter((r) => r.status === "REQUESTED").length;
  const submittedCount = requests.filter((r) => r.status === "SUBMITTED").length;
  const verifiedCount = requests.filter((r) => r.status === "VERIFIED").length;

  return (
    <div className="space-y-6">
      {/* Hidden shared file input for fulfilling document requests */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp,text/csv"
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1518]">Client Document Portal</h1>
          <p className="mt-1 text-sm text-slate-500">
            Request missing statements, collect client uploads securely, and verify compliance documents.
          </p>
        </div>

        {userRole !== "CLIENT" && (
          <Button onClick={() => setShowCreateModal(true)}>
            <svg className="mr-1.5 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Document Request
          </Button>
        )}
      </div>

      {/* Status Banner */}
      {banner && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            banner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-bold opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Completion Progress Bar */}
      {requests.length > 0 && (
        <div className="rounded-xl border border-[#E4E2DC] bg-white p-4 shadow-2xs">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0B1518]">
              Document Verification Progress
            </span>
            <span className="font-mono font-semibold text-emerald-700">
              {verifiedCount} of {requests.length} Verified (
              {Math.round((verifiedCount / requests.length) * 100)}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE5]">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${Math.round((verifiedCount / requests.length) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E4E2DC] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "ALL", label: "All Requests", count: requests.length },
              { id: "REQUESTED", label: "Awaiting Upload", count: requestedCount },
              { id: "SUBMITTED", label: "Submitted for Review", count: submittedCount },
              { id: "VERIFIED", label: "Verified", count: verifiedCount },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? "bg-obsidian-900 text-[#FAF9F6]"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label} <span className="ml-1 opacity-70">({tab.count})</span>
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Search document or client..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:w-64 rounded-lg border border-[#DFDDD4] bg-white px-3 py-1.5 text-xs text-[#0B1518] focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E4E2DC] bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-[#FAF9F6]">
            <tr>
              {["Document Request", "Client", "Status", "Due Date", "Submission", "Actions"].map((h) => (
                <th
                  key={h}
                  className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-0">
                  <TableSkeleton rows={4} />
                </td>
              </tr>
            ) : filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                  No document requests match this filter.
                </td>
              </tr>
            ) : (
              filteredRequests.map((req) => {
                const dueDateObj = req.dueDate ? new Date(req.dueDate) : null;
                const dueStr = dueDateObj
                  ? dueDateObj.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "No deadline";
                const daysLeft = dueDateObj
                  ? Math.ceil((dueDateObj.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                  : null;
                const isUrgent =
                  req.status !== "VERIFIED" && daysLeft !== null && daysLeft <= 7;
                const isOverdue =
                  req.status !== "VERIFIED" && daysLeft !== null && daysLeft < 0;

                return (
                  <tr key={req.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-[#0B1518]">{req.title}</div>
                      {req.description && (
                        <div className="mt-0.5 max-w-md text-xs text-slate-500 line-clamp-1">
                          {req.description}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-medium text-slate-800">
                        {req.client?.companyName || "Client Account"}
                      </div>
                      <div className="text-xs text-slate-400">{req.client?.taxEntity}</div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <Badge variant={statusVariant[req.status]}>{req.status}</Badge>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-slate-600 text-xs">
                      <div className="flex items-center gap-2">
                        <span>{dueStr}</span>
                        {isOverdue ? (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            Overdue
                          </span>
                        ) : isUrgent ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            Due Soon
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-xs">
                      {req.submittedFileUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewReq(req)}
                          className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
                          </svg>
                          Inspect File
                        </button>
                      ) : (
                        <span className="text-slate-400">Pending upload</span>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {req.status === "REQUESTED" && (
                          <button
                            type="button"
                            disabled={uploadingId === req.id}
                            onClick={() => triggerFileUpload(req.id)}
                            className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                          >
                            {uploadingId === req.id ? "Uploading..." : "Upload File"}
                          </button>
                        )}
                        {req.status === "SUBMITTED" && userRole !== "CLIENT" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(req.id, "VERIFIED")}
                              className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(req.id, "REQUESTED")}
                              className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100 transition-colors"
                            >
                              Re-request
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setPreviewReq(req)}
                          className="rounded-md border border-[#E4E2DC] px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-[#FAF9F6] transition-colors"
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* New Request Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-[#0B1518]">New Document Request</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Client Company <span className="text-rose-500">*</span>
                </label>
                <select
                  value={newClientId}
                  onChange={(e) => setNewClientId(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#DFDDD4] bg-white px-3 py-2 text-sm text-[#0B1518] focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName} ({c.taxEntity})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Document Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., 2026 Q4 Bank Statements & W-9 Batch"
                  className="w-full rounded-lg border border-[#DFDDD4] px-3 py-2 text-sm text-[#0B1518] focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Instructions for Client
                </label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Specify exact accounts, date ranges, or IRS forms needed..."
                  className="w-full rounded-lg border border-[#DFDDD4] px-3 py-2 text-sm text-[#0B1518] focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Due Date
                </label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full rounded-lg border border-[#DFDDD4] px-3 py-2 text-sm text-[#0B1518] focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" isLoading={isCreating}>
                  Send Request
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details & File Preview Modal */}
      {previewReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0B1518]">{previewReq.title}</h2>
                <p className="text-xs text-slate-500">
                  {previewReq.client?.companyName} • Requested by{" "}
                  {previewReq.requestedBy?.fullName || "CPA Team"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReq(null)}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                &times;
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={statusVariant[previewReq.status]}>
                {previewReq.status}
              </Badge>
              {previewReq.dueDate && (
                <span className="text-xs text-slate-500">
                  Due {new Date(previewReq.dueDate).toLocaleDateString()}
                </span>
              )}
            </div>

            {previewReq.description && (
              <p className="rounded-lg bg-[#FAF9F6] border border-[#E4E2DC] p-3 text-xs text-slate-700 leading-relaxed">
                {previewReq.description}
              </p>
            )}

            {previewReq.submittedFileUrl ? (
              <div className="rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] p-4 text-center">
                {previewReq.submittedFileUrl.startsWith("data:image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewReq.submittedFileUrl}
                    alt="Submitted document"
                    className="mx-auto max-h-72 rounded object-contain"
                  />
                ) : (
                  <div className="space-y-2 py-4">
                    <p className="text-sm font-semibold text-slate-800">
                      Submitted Document Ready
                    </p>
                    <p className="text-xs text-slate-500 break-all">
                      {previewReq.submittedFileUrl.startsWith("data:")
                        ? "Embedded document uploaded securely"
                        : previewReq.submittedFileUrl}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#DFDDD4] bg-[#FAF9F6] p-6 text-center text-xs text-slate-500">
                No file submitted yet. Use &ldquo;Upload File&rdquo; to fulfill this request.
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              {previewReq.status === "REQUESTED" && (
                <Button
                  type="button"
                  onClick={() => triggerFileUpload(previewReq.id)}
                >
                  Upload File
                </Button>
              )}
              {previewReq.status === "SUBMITTED" && userRole !== "CLIENT" && (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleStatusChange(previewReq.id, "REQUESTED")}
                  >
                    Request Revision
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleStatusChange(previewReq.id, "VERIFIED")}
                  >
                    Mark as Verified
                  </Button>
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPreviewReq(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
