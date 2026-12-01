import React from "react";

interface CardProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

/** Card container with optional header section. */
export function Card({ title, description, children, className = "" }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-[#E4E2DC] bg-white shadow-[0_1px_3px_rgba(11,21,24,0.04)] ${className}`}
    >
      {(title || description) && (
        <div className="border-b border-[#EFECE5] px-6 py-4">
          {title && <h3 className="text-base font-bold tracking-tight text-[#0B1518]">{title}</h3>}
          {description && (
            <p className="mt-0.5 text-xs text-slate-500">{description}</p>
          )}
        </div>
      )}
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}
