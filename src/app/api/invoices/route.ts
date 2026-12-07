import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { InvoiceService } from "@/lib/services/invoice.service";
import { resolveScopedClientIds } from "@/lib/client-scope";
import { createInvoiceSchema } from "@/lib/validations/invoice.schema";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return errorResponse("Unauthorized", 401);
  }

  const scopedClientIds = await resolveScopedClientIds(user);
  const { searchParams } = new URL(request.url);
  const requestedClientId = searchParams.get("clientId") || undefined;
  const stagingStatus = (searchParams.get("status") as any) || undefined;
  const search = searchParams.get("search") || undefined;
  const page = searchParams.get("page") ? parseInt(searchParams.get("page")!, 10) : 1;
  const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : 20;

  try {
    const result = await InvoiceService.getInvoices(user.firmId, {
      clientId: requestedClientId,
      stagingStatus,
      search,
      page,
      limit,
    });

    if (scopedClientIds !== undefined) {
      const scoped = result.invoices.filter((inv: any) =>
        scopedClientIds.includes(inv.clientId || inv.client?.id)
      );
      return successResponse(scoped, 200, {
        total: scoped.length,
        page: 1,
        limit,
      });
    }

    return successResponse(result.invoices, 200, result.meta);
  } catch (error) {
    console.warn("GET /api/invoices DB lookup failed, returning demo staging invoices:", error);
    const demoInvoices = [
      {
        id: "demo-inv-1",
        invoiceNumber: "INV-AWS-2026-891",
        vendorName: "Amazon Web Services, Inc.",
        transactionDate: "2026-10-18T00:00:00.000Z",
        subtotal: 1300.0,
        taxAmount: 120.5,
        totalAmount: 1420.5,
        currency: "USD",
        category: "Software & Cloud Services",
        fileUrl: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=1000",
        stagingStatus: "PENDING",
        aiRawResponse: JSON.stringify({ confidenceScore: 96 }),
        client: { id: "c-1", companyName: "Nexus Dynamics LLC", taxEntity: "S_CORP" },
      },
      {
        id: "demo-inv-2",
        invoiceNumber: "STP-94821",
        vendorName: "Staples Business Depot",
        transactionDate: "2026-10-12T00:00:00.000Z",
        subtotal: 227.59,
        taxAmount: 18.21,
        totalAmount: 245.8,
        currency: "USD",
        category: "Office Supplies",
        fileUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=1000",
        stagingStatus: "APPROVED",
        aiRawResponse: JSON.stringify({ confidenceScore: 98 }),
        client: { id: "c-2", companyName: "Blue Harbor Logistics Inc", taxEntity: "C_CORP" },
      },
      {
        id: "demo-inv-3",
        invoiceNumber: "RES-7721",
        vendorName: "Highland Luxury Resort & Spa",
        transactionDate: "2026-10-05T00:00:00.000Z",
        subtotal: 3450.0,
        taxAmount: 350.0,
        totalAmount: 3800.0,
        currency: "USD",
        category: "Personal Expense / Disallowed",
        fileUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=1000",
        stagingStatus: "REJECTED",
        aiRawResponse: JSON.stringify({ confidenceScore: 89 }),
        client: { id: "c-3", companyName: "Green Leaf Organics", taxEntity: "SOLE_PROP" },
      },
    ];
    const filtered = demoInvoices.filter((inv) => {
      if (scopedClientIds !== undefined && !scopedClientIds.includes(inv.client.id)) {
        return false;
      }
      if (requestedClientId && inv.client.id !== requestedClientId) {
        return false;
      }
      return true;
    });
    return successResponse(filtered, 200, { total: filtered.length, page: 1, limit: 20 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const body = await request.json();
    const validatedData = createInvoiceSchema.parse(body);

    const invoice = await InvoiceService.createInvoice(validatedData, user.id);
    return successResponse(invoice, 201);
  } catch (error: any) {
    console.error("POST /api/invoices error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation failed", 422, error.errors);
    }
    return errorResponse("Failed to create invoice", 500);
  }
}
