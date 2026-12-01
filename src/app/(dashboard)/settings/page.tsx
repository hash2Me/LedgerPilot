"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface FirmMember {
  id: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "ACCOUNTANT" | "CLIENT";
}

interface FirmData {
  id: string;
  name: string;
  slug: string;
  billingTier: "FREE" | "PRO" | "ENTERPRISE";
  users: FirmMember[];
}

interface HealthServices {
  database: { connected: boolean; provider: string; message: string };
  auth: { configured: boolean };
  aiVisionOcr: { configured: boolean; mode: string };
  voiceStt: { configured: boolean; mode: string };
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const userName = session?.user?.name || "User";
  const userEmail = session?.user?.email || "";
  const userRole = ((session?.user as any)?.role || "ADMIN") as string;

  const [firm, setFirm] = useState<FirmData | null>(null);
  const [firmName, setFirmName] = useState("");
  const [firmSlug, setFirmSlug] = useState("");
  const [health, setHealth] = useState<HealthServices | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [firmRes, healthRes] = await Promise.all([
          fetch("/api/firm"),
          fetch("/api/health"),
        ]);

        if (firmRes.ok) {
          const firmJson = await firmRes.json();
          const data: FirmData = firmJson.data;
          setFirm(data);
          setFirmName(data.name || "");
          setFirmSlug(data.slug || "");
        }

        if (healthRes.ok) {
          const healthJson = await healthRes.json();
          setHealth(healthJson.data?.services || null);
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      }
    }
    load();
  }, []);

  async function handleSaveFirm(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setBanner(null);

    try {
      const res = await fetch("/api/firm", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: firmName.trim(), slug: firmSlug.trim() }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update firm settings");
      }

      setFirm((prev) =>
        prev ? { ...prev, name: json.data.name, slug: json.data.slug } : prev
      );
      setBanner({ type: "success", text: "Firm settings saved successfully." });
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setIsSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-[#DFDDD4] bg-white px-3 py-2 text-sm text-[#0B1518] focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 disabled:bg-[#FAF9F6] disabled:text-slate-500";
  const labelCls = "block text-sm font-medium text-slate-700 mb-1.5";

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1518]">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your profile, firm details, team access, and integration readiness.
        </p>
      </div>

      {banner && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            banner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* ---- Profile ---- */}
      <Card title="Profile" description="Your signed-in LedgerPilot account.">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Full Name</label>
            <input className={inputCls} value={userName} disabled />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input className={inputCls} value={userEmail} disabled />
          </div>
          <div>
            <label className={labelCls}>Role</label>
            <div className="pt-2">
              <Badge variant={userRole === "ADMIN" ? "info" : userRole === "ACCOUNTANT" ? "success" : "default"}>
                {userRole}
              </Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* ---- System Integration & Database Readiness ---- */}
      <Card
        title="Platform Integration Status"
        description="Live health check of PostgreSQL, Authentication, and AI Pipelines."
      >
        {health ? (
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] p-3">
              <div>
                <p className="font-semibold text-slate-800">PostgreSQL Database</p>
                <p className="text-slate-500">{health.database.message}</p>
              </div>
              <Badge variant={health.database.connected ? "success" : "warning"}>
                {health.database.connected ? "Connected" : "Demo Mode"}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] p-3">
              <div>
                <p className="font-semibold text-slate-800">NextAuth JWT &amp; RBAC</p>
                <p className="text-slate-500">Session signing &amp; route middleware</p>
              </div>
              <Badge variant={health.auth.configured ? "success" : "danger"}>
                {health.auth.configured ? "Active" : "Missing Secret"}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] p-3">
              <div>
                <p className="font-semibold text-slate-800">AI Vision OCR</p>
                <p className="text-slate-500">Mode: {health.aiVisionOcr.mode}</p>
              </div>
              <Badge variant={health.aiVisionOcr.configured ? "success" : "info"}>
                {health.aiVisionOcr.configured ? "Live OpenAI" : "Demo Extractor"}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] p-3">
              <div>
                <p className="font-semibold text-slate-800">Voice-to-Ledger STT</p>
                <p className="text-slate-500">Mode: {health.voiceStt.mode}</p>
              </div>
              <Badge variant={health.voiceStt.configured ? "success" : "info"}>
                {health.voiceStt.configured ? "Live Whisper" : "Demo Transcriber"}
              </Badge>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400">Checking integration health...</p>
        )}
      </Card>

      {/* ---- Firm ---- */}
      <Card title="Firm Settings" description="Manage your firm details. Only administrators can modify these settings.">
        <form onSubmit={handleSaveFirm} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Firm Name</label>
              <input
                className={inputCls}
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                disabled={userRole !== "ADMIN"}
              />
            </div>
            <div>
              <label className={labelCls}>Portal Slug</label>
              <input
                className={inputCls}
                value={firmSlug}
                onChange={(e) => setFirmSlug(e.target.value)}
                disabled={userRole !== "ADMIN"}
              />
            </div>
          </div>

          {userRole !== "ADMIN" && (
            <p className="text-xs text-amber-600">
              Only users with the <strong>ADMIN</strong> role can update firm settings.
            </p>
          )}

          {userRole === "ADMIN" && (
            <div className="flex justify-end">
              <Button type="submit" isLoading={isSaving}>
                Save Changes
              </Button>
            </div>
          )}
        </form>
      </Card>

      {/* ---- Team ---- */}
      <Card title="Team Roster" description="Members of your accounting firm and client portal users.">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-[#FAF9F6]">
              <tr>
                {["Name", "Email", "Role"].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(firm?.users || []).map((m) => (
                <tr key={m.email} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-[#0B1518]">
                    {m.fullName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                    {m.email}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Badge
                      variant={
                        m.role === "ADMIN"
                          ? "info"
                          : m.role === "ACCOUNTANT"
                          ? "success"
                          : "default"
                      }
                    >
                      {m.role}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ---- Billing ---- */}
      <Card title="Billing Plan" description="Your firm's current subscription tier.">
        <div className="flex items-center justify-between rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] p-5">
          <div>
            <p className="text-lg font-semibold text-[#0B1518]">
              {firm?.billingTier || "PRO"} Tier
            </p>
            <p className="text-sm text-slate-500">
              Unlimited clients · Vision OCR Staging · Groq Whisper Voice Memos
            </p>
          </div>
          <Badge variant="success">Active</Badge>
        </div>
      </Card>
    </div>
  );
}
