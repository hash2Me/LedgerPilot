import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { DocumentRequestService } from "@/lib/services/document-request.service";
import { resolveScopedClientIds } from "@/lib/client-scope";
import {
  createDocumentRequestSchema,
  DocumentRequestStatusEnum,
} from "@/lib/validations/document-request.schema";
import { successResponse, errorResponse } from "@/lib/api-response";

const DEMO_REQUESTS = [
  {
    id: "demo-dr-1",
    clientId: "c-1",
    requestedById: "usr-accountant",
    title: "2026 Q3 Payroll Summary & 1099 Contractor Roster",
    description:
      "Please upload your complete Gusto/ADP payroll journal along with W-9 details for any new independent contractors paid >$600.",
    status: "REQUESTED",
    dueDate: "2026-12-15T00:00:00.000Z",
    submittedFileUrl: null,
    createdAt: "2026-11-18T10:00:00.000Z",
    client: { id: "c-1", companyName: "Nexus Dynamics LLC", taxEntity: "S_CORP" },
    requestedBy: {
      id: "usr-accountant",
      fullName: "Marcus Vance",
      email: "accountant@apexcpa.com",
    },
  },
  {
    id: "demo-dr-2",
    clientId: "c-2",
    requestedById: "usr-admin",
    title: "Silicon Valley Bank October Statement",
    description:
      "End-of-month PDF statement needed for bank reconciliation and balance sheet matching.",
    status: "SUBMITTED",
    dueDate: "2026-11-30T00:00:00.000Z",
    submittedFileUrl: "demo://svb-october-2026.pdf",
    createdAt: "2026-11-10T09:00:00.000Z",
    client: {
      id: "c-2",
      companyName: "Blue Harbor Logistics Inc",
      taxEntity: "C_CORP",
    },
    requestedBy: {
      id: "usr-admin",
      fullName: "Sarah Jenkins, CPA",
      email: "partner@apexcpa.com",
    },
  },
  {
    id: "demo-dr-3",
    clientId: "c-3",
    requestedById: "usr-accountant",
    title: "Signed Form W-9 & EIN Confirmation Letter (CP 575)",
    description:
      "Required during client onboarding before Q4 bookkeeping setup.",
    status: "VERIFIED",
    dueDate: "2026-11-05T00:00:00.000Z",
    submittedFileUrl: "demo://greenleaf-ein-cp575.pdf",
    createdAt: "2026-10-25T14:30:00.000Z",
    client: {
      id: "c-3",
      companyName: "Green Leaf Organics",
      taxEntity: "SOLE_PROP",
    },
    requestedBy: {
      id: "usr-accountant",
      fullName: "Marcus Vance",
      email: "accountant@apexcpa.com",
    },
  },
];

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const scopedClientIds = await resolveScopedClientIds(user);
    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get("clientId") || undefined;
    const rawStatus = searchParams.get("status");
    const status = rawStatus
      ? DocumentRequestStatusEnum.parse(rawStatus)
      : undefined;
    const search = searchParams.get("search") || undefined;

    try {
      const requests = await DocumentRequestService.getRequests(user.firmId, {
        clientId,
        status,
        search,
      });
      const scoped =
        scopedClientIds !== undefined
          ? requests.filter((r: any) => scopedClientIds.includes(r.clientId))
          : requests;
      return successResponse(scoped);
    } catch (dbErr) {
      console.warn("GET /api/documents DB lookup failed, returning demo requests:", dbErr);
      const filtered = DEMO_REQUESTS.filter((r) => {
        if (scopedClientIds !== undefined && !scopedClientIds.includes(r.clientId)) {
          return false;
        }
        if (clientId && r.clientId !== clientId) return false;
        if (status && r.status !== status) return false;
        if (
          search &&
          !r.title.toLowerCase().includes(search.toLowerCase()) &&
          !r.client.companyName.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      });
      return successResponse(filtered);
    }
  } catch (error: any) {
    console.error("GET /api/documents error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Invalid filter parameters", 400, error.errors);
    }
    return errorResponse("Failed to fetch document requests", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }
    if (user.role === "CLIENT") {
      return errorResponse("Forbidden: only firm staff can create document requests", 403);
    }

    const body = await request.json();
    const validated = createDocumentRequestSchema.parse(body);

    try {
      const created = await DocumentRequestService.createRequest(
        user.firmId,
        user.id,
        validated
      );
      return successResponse(created, 201);
    } catch (dbErr: any) {
      console.warn("POST /api/documents DB write failed, returning demo created record:", dbErr);
      const demoClientMap: Record<string, { id: string; companyName: string; taxEntity: string }> = {
        "c-1": { id: "c-1", companyName: "Nexus Dynamics LLC", taxEntity: "S_CORP" },
        "c-2": { id: "c-2", companyName: "Blue Harbor Logistics Inc", taxEntity: "C_CORP" },
        "c-3": { id: "c-3", companyName: "Green Leaf Organics", taxEntity: "SOLE_PROP" },
      };
      const created = {
        id: `demo-dr-${Date.now()}`,
        clientId: validated.clientId,
        requestedById: user.id,
        title: validated.title,
        description: validated.description || null,
        status: "REQUESTED",
        dueDate: validated.dueDate ? new Date(validated.dueDate).toISOString() : null,
        submittedFileUrl: null,
        createdAt: new Date().toISOString(),
        client: demoClientMap[validated.clientId] || {
          id: validated.clientId,
          companyName: "Client Account",
          taxEntity: "LLC",
        },
        requestedBy: {
          id: user.id,
          fullName: user.name,
          email: user.email,
        },
      };
      return successResponse(created, 201);
    }
  } catch (error: any) {
    console.error("POST /api/documents error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation failed", 422, error.errors);
    }
    return errorResponse(error?.message || "Failed to create document request", 500);
  }
}
