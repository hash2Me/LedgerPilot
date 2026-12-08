import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { resolveScopedClientIds } from "@/lib/client-scope";
import { successResponse, errorResponse } from "@/lib/api-response";
import { isDemoModeEnabled } from "@/lib/auth-secret";

/**
 * Lightweight endpoint for sidebar badge counts so navigation
 * does not fetch full invoice and document request lists.
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    if (isDemoModeEnabled() && user.firmId.startsWith("demo-")) {
      return successResponse({
        pendingInvoices: user.role === "CLIENT" ? 1 : 2,
        openDocuments: user.role === "CLIENT" ? 1 : 2,
      });
    }

    const scopedClientIds = await resolveScopedClientIds(user);
    const clientFilter = scopedClientIds
      ? { clientId: { in: scopedClientIds } }
      : { client: { firmId: user.firmId } };

    const [pendingInvoices, openDocuments] = await Promise.all([
      prisma.invoice.count({
        where: {
          ...clientFilter,
          stagingStatus: "PENDING",
        },
      }),
      prisma.documentRequest.count({
        where: {
          ...clientFilter,
          status: { not: "VERIFIED" },
        },
      }),
    ]);

    return successResponse({ pendingInvoices, openDocuments });
  } catch (error) {
    console.warn("GET /api/dashboard/counts fallback:", error);
    return successResponse({
      pendingInvoices: 0,
      openDocuments: 0,
    });
  }
}
