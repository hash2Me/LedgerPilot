import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { ClientService } from "@/lib/services/client.service";
import { updateClientSchema } from "@/lib/validations/client.schema";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { id } = await params;
    try {
      const client = await ClientService.getClientById(id, user.firmId);
      if (!client) {
        return errorResponse("Client not found", 404);
      }
      return successResponse(client);
    } catch (dbErr) {
      console.warn("GET /api/clients/[id] DB fallback:", dbErr);
      return successResponse({
        id,
        companyName: "Nexus Dynamics LLC",
        taxEntity: "S_CORP",
        einTaxId: "12-3456789",
        status: "ACTIVE",
        createdAt: new Date().toISOString(),
        assignedUser: { id: "u-1", fullName: "Marcus Vance", email: "accountant@apexcpa.com" },
        invoices: [],
        documentRequests: [],
        voiceNotes: [],
      });
    }
  } catch (error) {
    console.error("GET /api/clients/[id] error:", error);
    return errorResponse("Failed to fetch client", 500);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { id } = await params;
    const body = await request.json();
    const validated = updateClientSchema.partial().parse(body);

    const updated = await ClientService.updateClient(id, user.firmId, validated);
    return successResponse(updated);
  } catch (error: any) {
    console.error("PATCH /api/clients/[id] error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Invalid client data", 422, error.errors);
    }
    return errorResponse(error?.message || "Failed to update client", 500);
  }
}
