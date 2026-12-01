"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const TAX_ENTITIES = [
  { value: "LLC", label: "LLC (Limited Liability Company)" },
  { value: "S_CORP", label: "S-Corp (Form 1120-S)" },
  { value: "C_CORP", label: "C-Corp (Form 1120)" },
  { value: "SOLE_PROP", label: "Sole Proprietorship" },
  { value: "PARTNERSHIP", label: "Partnership (Form 1065)" },
] as const;

interface FormState {
  companyName: string;
  taxEntity: string;
  einTaxId: string;
  status: "ACTIVE" | "ONBOARDING" | "ARCHIVED";
}

const INITIAL: FormState = {
  companyName: "",
  taxEntity: "",
  einTaxId: "",
  status: "ONBOARDING",
};

export default function NewClientPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitError(null);
  }

  function validate(): boolean {
    const e: typeof errors = {};
    if (form.companyName.trim().length < 2) {
      e.companyName = "Company name must be at least 2 characters.";
    }
    if (!form.taxEntity) {
      e.taxEntity = "Select a tax entity type.";
    }
    if (form.einTaxId && !/^\d{2}-\d{7}$/.test(form.einTaxId.trim())) {
      e.einTaxId = "EIN must be in XX-XXXXXXX format (e.g. 12-3456789).";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          taxEntity: form.taxEntity,
          einTaxId: form.einTaxId.trim() || undefined,
          status: form.status,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to create client");
      }

      router.push("/clients");
      router.refresh();
    } catch (err: any) {
      setSubmitError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-[#DFDDD4] bg-white px-3 py-2 text-sm text-[#0B1518] placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600";
  const labelCls = "block text-sm font-medium text-slate-700 mb-1.5";
  const errorCls = "mt-1 text-xs text-red-600";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Back link */}
      <Link
        href="/clients"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-[#0B1518] transition-colors"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        Back to Clients
      </Link>

      <Card title="New Client" description="Onboard a new business client to your firm.">
        {submitError && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Company Name */}
          <div>
            <label className={labelCls}>
              Company Name <span className="text-red-500">*</span>
            </label>
            <input
              className={inputCls}
              placeholder="Acme Corp LLC"
              value={form.companyName}
              onChange={(e) => set("companyName", e.target.value)}
            />
            {errors.companyName && <p className={errorCls}>{errors.companyName}</p>}
          </div>

          {/* Tax Entity */}
          <div>
            <label className={labelCls}>
              Tax Entity <span className="text-red-500">*</span>
            </label>
            <select
              className={inputCls}
              value={form.taxEntity}
              onChange={(e) => set("taxEntity", e.target.value)}
            >
              <option value="">Select entity type…</option>
              {TAX_ENTITIES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {errors.taxEntity && <p className={errorCls}>{errors.taxEntity}</p>}
          </div>

          {/* EIN */}
          <div>
            <label className={labelCls}>EIN / Tax ID</label>
            <input
              className={inputCls}
              placeholder="12-3456789"
              value={form.einTaxId}
              onChange={(e) => set("einTaxId", e.target.value)}
            />
            {errors.einTaxId && <p className={errorCls}>{errors.einTaxId}</p>}
          </div>

          {/* Status */}
          <div>
            <label className={labelCls}>Engagement Status</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) =>
                set("status", e.target.value as FormState["status"])
              }
            >
              <option value="ONBOARDING">Onboarding</option>
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <Button
              variant="secondary"
              type="button"
              onClick={() => router.push("/clients")}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create Client
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
