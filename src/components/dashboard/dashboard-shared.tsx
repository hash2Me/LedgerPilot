import Link from "next/link";
import type { ReactNode } from "react";

export interface DashboardStatItem {
  label: string;
  value: string;
  href: string;
  bgColor: string;
  textColor: string;
  iconColor: string;
  icon: ReactNode;
}

export interface DashboardWorkflowItem {
  title: string;
  desc: string;
  href: string;
  cta: string;
  tag: string;
}

export function StatCard({ stat }: { stat: DashboardStatItem }) {
  return (
    <Link
      href={stat.href}
      className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)] transition-all hover:border-emerald-500/50 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {stat.label}
          </p>
          <p
            className={`mt-2 font-mono text-3xl font-bold tabular-nums ${stat.textColor}`}
          >
            {stat.value}
          </p>
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bgColor} ${stat.iconColor}`}
        >
          {stat.icon}
        </div>
      </div>
    </Link>
  );
}

export function WorkflowActionCard({ action }: { action: DashboardWorkflowItem }) {
  return (
    <Link
      href={action.href}
      className="group flex flex-col justify-between rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_3px_rgba(11,21,24,0.04)] transition-all hover:border-emerald-600/50 hover:shadow-md"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-base font-bold text-[#0B1518] group-hover:text-emerald-800">
            {action.title}
          </h4>
          <span className="rounded-full border border-[#E4E2DC] bg-[#F7F6F2] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
            {action.tag}
          </span>
        </div>
        <p className="mt-1.5 text-sm text-slate-500">{action.desc}</p>
      </div>
      <span className="mt-4 inline-flex items-center text-xs font-semibold text-emerald-700">
        {action.cta} &rarr;
      </span>
    </Link>
  );
}
