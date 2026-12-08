import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ClientDashboard } from "@/components/dashboard/client-dashboard";
import { AccountantDashboard } from "@/components/dashboard/accountant-dashboard";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userName = session?.user?.name || "there";
  const userEmail = session?.user?.email || "";
  const userId = ((session?.user as any)?.id || "") as string;
  const firmId = ((session?.user as any)?.firmId || "") as string;
  const userRole = ((session?.user as any)?.role || "ADMIN") as string;

  if (userRole === "CLIENT") {
    return (
      <ClientDashboard
        userId={userId}
        userName={userName}
        userEmail={userEmail}
        firmId={firmId}
      />
    );
  }

  if (userRole === "ACCOUNTANT") {
    return (
      <AccountantDashboard
        userId={userId}
        userName={userName}
        userEmail={userEmail}
        firmId={firmId}
      />
    );
  }

  return <AdminDashboard userName={userName} firmId={firmId} />;
}
