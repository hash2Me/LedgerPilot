"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Managing Partner",
  ACCOUNTANT: "Staff Accountant",
  CLIENT: "Client Portal",
};

function getBreadcrumbs(pathname: string, role: string): Array<{ label: string; href: string }> {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0 || (segments.length === 1 && segments[0] === "dashboard")) {
    return [{ label: "Dashboard", href: "/dashboard" }];
  }

  const labelMap: Record<string, string> = {
    clients: role === "ACCOUNTANT" ? "My Clients" : "Clients",
    invoices: role === "ACCOUNTANT" ? "Staging Queue" : role === "CLIENT" ? "My Receipts" : "Invoices",
    "voice-notes": "Voice Notes",
    documents: "Documents",
    "tax-assistant": "Tax Assistant",
    settings: "Settings",
    new: "New",
  };

  return segments.map((seg, idx) => {
    const href = "/" + segments.slice(0, idx + 1).join("/");
    const label =
      labelMap[seg] ||
      (seg.length > 16 ? "Detail View" : seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));
    return { label, href };
  });
}

export function Header() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [quickClients, setQuickClients] = useState<Array<{ id: string; companyName: string; taxEntity: string }>>([]);
  const [quickInvoices, setQuickInvoices] = useState<Array<{ id: string; vendorName: string; totalAmount: number | string }>>([]);
  const [searchLoaded, setSearchLoaded] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const userName = session?.user?.name || "User";
  const userRole = ((session?.user as any)?.role || "ADMIN") as string;
  const roleLabel = ROLE_LABELS[userRole] || userRole;
  const breadcrumbs = getBreadcrumbs(pathname, userRole);

  const commands = [
    { label: "Dashboard Overview", href: "/dashboard", tag: "Page", roles: ["ADMIN", "ACCOUNTANT", "CLIENT"] },
    { label: userRole === "ACCOUNTANT" ? "My Assigned Clients" : "Client Roster", href: "/clients", tag: "CRM", roles: ["ADMIN", "ACCOUNTANT"] },
    { label: "Onboard New Client", href: "/clients/new", tag: "Action", roles: ["ADMIN"] },
    { label: userRole === "CLIENT" ? "My Receipts & Uploads" : "Invoice Staging Queue", href: "/invoices", tag: "AI OCR", roles: ["ADMIN", "ACCOUNTANT", "CLIENT"] },
    { label: "Voice-to-Ledger Studio", href: "/voice-notes", tag: "Whisper", roles: ["ADMIN", "ACCOUNTANT"] },
    { label: "Client Document Portal", href: "/documents", tag: "Docs", roles: ["ADMIN", "ACCOUNTANT", "CLIENT"] },
    { label: "Tax & Compliance Assistant", href: "/tax-assistant", tag: "AI Guide", roles: ["ADMIN", "ACCOUNTANT", "CLIENT"] },
    { label: "Workspace Settings", href: "/settings", tag: "Config", roles: ["ADMIN", "ACCOUNTANT", "CLIENT"] },
  ].filter(
    (c) =>
      c.roles.includes(userRole) &&
      c.label.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!cmdOpen || searchLoaded) return;
    let active = true;
    async function loadPaletteRecords() {
      try {
        const [invRes, cliRes] = await Promise.all([
          fetch("/api/invoices"),
          userRole !== "CLIENT" ? fetch("/api/clients") : Promise.resolve(null),
        ]);
        if (active && invRes.ok) {
          const invJson = await invRes.json();
          setQuickInvoices((invJson.data || []).slice(0, 20));
        }
        if (active && cliRes && cliRes.ok) {
          const cliJson = await cliRes.json();
          setQuickClients((cliJson.data || []).slice(0, 20));
        }
      } catch {
        // Non-blocking quick search
      } finally {
        if (active) setSearchLoaded(true);
      }
    }
    loadPaletteRecords();
    return () => {
      active = false;
    };
  }, [cmdOpen, searchLoaded, userRole]);

  const normalizedQuery = cmdQuery.trim().toLowerCase();
  const matchedClients = normalizedQuery
    ? quickClients
        .filter((c) => c.companyName.toLowerCase().includes(normalizedQuery))
        .slice(0, 4)
    : [];
  const matchedInvoices = normalizedQuery
    ? quickInvoices
        .filter((i) => i.vendorName.toLowerCase().includes(normalizedQuery))
        .slice(0, 4)
    : [];

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E4E2DC] bg-[#F7F6F2]/85 px-4 backdrop-blur-md lg:px-8">
        {/* Left: Breadcrumb Trail */}
        <div className="flex items-center gap-2">
          <div className="w-10 lg:hidden" />
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <span key={crumb.href} className="flex items-center gap-1.5">
                  {idx > 0 && <span className="text-slate-400">/</span>}
                  {isLast ? (
                    <span className="font-bold tracking-tight text-[#0B1518]">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="font-medium text-slate-500 transition-colors hover:text-emerald-700"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </span>
              );
            })}
          </nav>
        </div>

        {/* Right: Quick Command Trigger, Role Pill, User Dropdown */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setCmdQuery("");
              setCmdOpen(true);
            }}
            className="hidden items-center gap-2 rounded-lg border border-[#E4E2DC] bg-white px-3 py-1.5 text-xs text-slate-500 shadow-2xs transition-colors hover:border-emerald-600/40 hover:text-[#0B1518] sm:inline-flex"
          >
            <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
            </svg>
            <span>Quick Jump</span>
            <kbd className="rounded border border-[#E4E2DC] bg-[#F7F6F2] px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
              Ctrl K
            </kbd>
          </button>

          <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 md:inline-flex">
            {roleLabel}
          </span>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 rounded-xl border border-[#DFDDD4] bg-white px-2.5 py-1.5 text-sm transition-colors hover:border-emerald-600/40"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                {userName.charAt(0).toUpperCase()}
              </div>
              <span className="hidden max-w-[120px] truncate text-xs font-semibold text-[#0B1518] sm:block">
                {userName}
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 text-slate-400">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[#E4E2DC] bg-white py-1.5 shadow-xl">
                <div className="border-b border-[#E4E2DC] px-3.5 py-2">
                  <p className="truncate text-xs font-semibold text-[#0B1518]">
                    {userName}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {roleLabel}
                  </p>
                </div>
                <Link
                  href="/settings"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F7F6F2]"
                >
                  Settings &amp; Profile
                </Link>
                <Link
                  href="/"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F7F6F2]"
                >
                  Product Overview
                </Link>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Ctrl+K Quick Command Palette */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-24 backdrop-blur-xs"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E4E2DC] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#E4E2DC] px-4 py-3">
              <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Search pages, clients, or invoice vendors..."
                className="w-full text-sm text-[#0B1518] placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded border border-[#E4E2DC] px-1.5 py-0.5 font-mono text-[10px] text-slate-500"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {commands.length === 0 &&
              matchedClients.length === 0 &&
              matchedInvoices.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-slate-500">
                  No matching pages, clients, or invoices found.
                </p>
              ) : (
                <>
                  {commands.map((cmd) => (
                    <button
                      key={cmd.href}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push(cmd.href);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-[#0B1518] transition-colors hover:bg-emerald-50 hover:text-emerald-900"
                    >
                      <span className="font-medium">{cmd.label}</span>
                      <span className="rounded-full border border-[#E4E2DC] bg-[#F7F6F2] px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {cmd.tag}
                      </span>
                    </button>
                  ))}
                  {matchedClients.map((client) => (
                    <button
                      key={`cli-${client.id}`}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push(`/clients/${client.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-[#0B1518] transition-colors hover:bg-emerald-50 hover:text-emerald-900"
                    >
                      <span className="font-medium">{client.companyName}</span>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Client &middot; {client.taxEntity.replace("_", "-")}
                      </span>
                    </button>
                  ))}
                  {matchedInvoices.map((inv) => (
                    <button
                      key={`inv-${inv.id}`}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push(`/invoices/${inv.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-[#0B1518] transition-colors hover:bg-emerald-50 hover:text-emerald-900"
                    >
                      <span className="font-medium">{inv.vendorName}</span>
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                        Invoice &middot; ${Number(inv.totalAmount).toFixed(2)}
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
