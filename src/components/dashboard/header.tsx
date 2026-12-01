"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";

function getPageTitle(pathname: string): string {
  if (pathname === "/" || pathname === "/dashboard") return "Dashboard";
  const segment = pathname.split("/").filter(Boolean)[0];
  if (!segment) return "Dashboard";
  return segment
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function Header() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const userName = session?.user?.name || "User";
  const userRole = ((session?.user as any)?.role || "ADMIN") as string;
  const pageTitle = getPageTitle(pathname);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E4E2DC] bg-[#F7F6F2]/85 px-4 backdrop-blur-md lg:px-8">
      {/* Left: Page title */}
      <div className="flex items-center gap-3">
        <div className="w-10 lg:hidden" />
        <h1 className="text-lg font-bold tracking-tight text-[#0B1518]">
          {pageTitle}
        </h1>
      </div>

      {/* Right: Overview link, notification, user dropdown */}
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="hidden rounded-lg border border-[#E4E2DC] bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-emerald-600/40 hover:text-emerald-800 sm:inline-flex"
        >
          Overview
        </Link>

        <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 md:inline-flex">
          {userRole}
        </span>

        {/* User avatar dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 rounded-xl border border-transparent p-1.5 transition-colors hover:border-[#E4E2DC] hover:bg-white"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
              {userName.charAt(0).toUpperCase()}
            </div>
            <span className="hidden text-sm font-semibold text-[#0B1518] md:block">
              {userName}
            </span>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="hidden h-4 w-4 text-slate-500 md:block">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[#E4E2DC] bg-white py-1.5 shadow-xl">
              <div className="border-b border-[#EFECE5] px-4 py-2">
                <p className="text-sm font-semibold text-[#0B1518]">{userName}</p>
                <p className="truncate text-xs text-slate-500">
                  {session?.user?.email}
                </p>
              </div>
              <Link
                href="/settings"
                onClick={() => setDropdownOpen(false)}
                className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-[#F7F6F2]"
              >
                Firm Settings &amp; Health
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex w-full items-center gap-2 px-4 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
