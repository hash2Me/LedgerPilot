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
        router.push("/");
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
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 className="mb-1 text-xl font-semibold text-slate-900">
          Sign in to your account
        </h2>
        <p className="mb-6 text-sm text-slate-500">
          Enter your credentials to access the dashboard
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-slate-700"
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-slate-700"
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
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

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <p className="font-semibold text-slate-700 mb-2">⚡ Quick Fill Demo Credentials:</p>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEmail("partner@apexcpa.com");
                setPassword("Password123!");
              }}
              className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 border border-slate-200 text-left hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <span className="font-medium text-slate-800">Admin Partner CPA</span>
              <span className="text-slate-400 font-mono">partner@apexcpa.com</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("accountant@apexcpa.com");
                setPassword("Password123!");
              }}
              className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 border border-slate-200 text-left hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <span className="font-medium text-slate-800">Staff Accountant</span>
              <span className="text-slate-400 font-mono">accountant@apexcpa.com</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("alex@nexusdynamics.io");
                setPassword("Password123!");
              }}
              className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 border border-slate-200 text-left hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <span className="font-medium text-slate-800">Client Portal User</span>
              <span className="text-slate-400 font-mono">alex@nexusdynamics.io</span>
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
