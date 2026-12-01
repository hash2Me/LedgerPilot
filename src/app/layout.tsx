import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "LedgerPilot — AI-Native CPA Practice & Bookkeeping Suite",
  description:
    "AI-Native Client Portal, CRM & Automated Bookkeeping Suite for CPAs and Modern Accounting Firms",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
