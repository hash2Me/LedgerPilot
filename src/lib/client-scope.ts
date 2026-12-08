import { prisma } from "@/lib/prisma";
import { isDemoModeEnabled } from "@/lib/auth-secret";

interface ScopeUser {
  id: string;
  email: string;
  firmId: string;
  role: string;
  clientId?: string | null;
}

/**
 * Resolves the single Client ID associated with a CLIENT-role user.
 * Prefers an explicit User.clientId link before falling back to email-domain matching.
 * Returns `undefined` for ADMIN / ACCOUNTANT users.
 */
export async function resolveClientIdForUser(
  user: ScopeUser
): Promise<string | undefined> {
  if (user.role !== "CLIENT") {
    return undefined;
  }

  if (user.clientId) {
    return user.clientId;
  }

  // Demo fallback mode
  if (
    isDemoModeEnabled() &&
    (user.firmId.startsWith("demo-") || user.id === "usr-client")
  ) {
    return "c-1"; // Nexus Dynamics LLC (alex@nexusdynamics.io)
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { clientId: true },
    });
    if (dbUser?.clientId) {
      return dbUser.clientId;
    }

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
    return isDemoModeEnabled() ? "c-1" : undefined;
  }
}

/**
 * Resolves the list of Client IDs visible to the current user based on role:
 * - ADMIN: `undefined` (unrestricted firm-wide access)
 * - ACCOUNTANT: assigned clients only (`assignedUserId === user.id`)
 * - CLIENT: their own single client record
 */
export async function resolveScopedClientIds(
  user: ScopeUser
): Promise<string[] | undefined> {
  if (user.role === "ADMIN") {
    return undefined;
  }

  if (user.role === "CLIENT") {
    const clientId = await resolveClientIdForUser(user);
    return clientId ? [clientId] : [];
  }

  if (user.role === "ACCOUNTANT") {
    if (
      isDemoModeEnabled() &&
      (user.firmId.startsWith("demo-") || user.id === "usr-accountant")
    ) {
      // Marcus Vance is assigned to Nexus Dynamics LLC (c-1) and Green Leaf Organics (c-3)
      return ["c-1", "c-3"];
    }

    try {
      const assigned = await prisma.client.findMany({
        where: { firmId: user.firmId, assignedUserId: user.id },
        select: { id: true },
      });
      return assigned.map((c) => c.id);
    } catch {
      return isDemoModeEnabled() ? ["c-1", "c-3"] : [];
    }
  }

  return [];
}
