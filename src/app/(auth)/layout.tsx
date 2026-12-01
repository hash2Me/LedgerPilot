import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F6F2] bg-paper-grid px-4 py-10">
      {/* Branding */}
      <div className="mb-8 flex flex-col items-center gap-2">
        <Link
          href="/"
          className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white shadow-md shadow-emerald-950/20">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M8 10h8" />
              <path d="M8 14h4" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1518]">
            LedgerPilot
          </h1>
        </Link>
        <p className="text-sm text-slate-600">
          Editorial Ledger &amp; AI Bookkeeping for Modern CPAs
        </p>
        <Link
          href="/"
          className="mt-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
        >
          &larr; Back to Overview
        </Link>
      </div>

      {/* Auth form container */}
      {children}
    </div>
  );
}
