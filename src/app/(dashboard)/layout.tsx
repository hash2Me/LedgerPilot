import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { TaxAssistantWidget } from "@/components/dashboard/tax-assistant-widget";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F6F2] text-[#0B1518]">
      {/* Fixed-width dark obsidian sidebar */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">{children}</main>
      </div>

      {/* Floating Tax FAQ & Client Inquiry Widget */}
      <TaxAssistantWidget />
    </div>
  );
}
