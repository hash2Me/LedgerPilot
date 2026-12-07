import { prisma } from "@/lib/prisma";

interface ScopeUser {
  id: string;
  email: string;
  firmId: string;
  role: string;
}

/**
 * Resolves the single Client ID associated with a CLIENT-role user.
 * Returns `undefined` for ADMIN / ACCOUNTANT users (who have firm-wide access).
 */
export async function resolveClientIdForUser(
  user: ScopeUser
): Promise<string | undefined> {
  if (user.role !== "CLIENT") {
    return undefined;
  }

  // Demo fallback mode
  if (user.firmId.startsWith("demo-") || user.id === "usr-client") {
    return "c-1"; // Nexus Dynamics LLC (alex@nexusdynamics.io)
  }

  try {
    const clients = await prisma.client.findMany({
      where: { firmId: user.firmId },
      select: { id: true, companyName: true },
      orderBy: { createdAt: "asc" },
    });

    if (clients.length === 0) return undefined;

    // Match email domain (e.g., "nexusdynamics" in alex@nexusdynamics.io) to companyName
    const emailDomain = user.email.split("@")[1]?.split(".")[0]?.toLowerCase();
    if (emailDomain) {
      const domainMatch = clients.find((c) =>
        c.companyName.toLowerCase().replace(/[^a-z0-9]/g, "").includes(emailDomain)
      );
      if (domainMatch) return domainMatch.id;
    }

    // Fallback: check if user uploaded any invoice
    const uploadedInv = await prisma.invoice.findFirst({
      where: { uploadedById: user.id },
      select: { clientId: true },
    });
    if (uploadedInv) return uploadedInv.clientId;

    return clients[0].id;
  } catch {
    return "c-1";
  }
}
