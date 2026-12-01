"use client";

import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password. Please try again.");
      } else {
        const params = new URLSearchParams(window.location.search);
        const callbackUrl = params.get("callbackUrl");
        const target =
          callbackUrl && callbackUrl.startsWith("/") && callbackUrl !== "/"
            ? callbackUrl
            : "/dashboard";
        router.push(target);
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl border border-[#E4E2DC] bg-white p-8 shadow-lg shadow-[#0B1518]/[0.04]">
        <h2 className="mb-1 text-xl font-bold tracking-tight text-[#0B1518]">
          Sign in to your workspace
        </h2>
        <p className="mb-6 text-sm text-slate-500">
          Enter your credentials to access your CPA firm portal
        </p>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@yourfirm.com"
              className="w-full rounded-xl border border-[#DFDDD4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#0B1518] placeholder-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#DFDDD4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#0B1518] placeholder-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <svg
                  className="mr-2 h-4 w-4 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Signing in…
              </>
            ) : (
              "Sign in"
            )}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-[#E4E2DC] bg-[#F7F6F2] p-3.5 text-xs">
          <p className="mb-2 font-semibold text-[#0B1518]">
            Quick-Fill Demo Accounts:
          </p>
          <div className="flex flex-col gap-1.5">
            {[
              { role: "Admin Partner CPA", email: "partner@apexcpa.com" },
              { role: "Staff Accountant", email: "accountant@apexcpa.com" },
              { role: "Client Portal User", email: "alex@nexusdynamics.io" },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => {
                  setEmail(demo.email);
                  setPassword("Password123!");
                }}
                className="flex items-center justify-between rounded-lg border border-[#E4E2DC] bg-white px-2.5 py-1.5 text-left transition-colors hover:border-emerald-600 hover:bg-emerald-50/50"
              >
                <span className="font-semibold text-[#0B1518]">{demo.role}</span>
                <span className="font-mono text-[11px] text-slate-500">
                  {demo.email}
                </span>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Create firm account
          </Link>
        </p>
      </div>
    </div>
  );
}
