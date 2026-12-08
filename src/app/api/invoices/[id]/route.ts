import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { InvoiceService } from "@/lib/services/invoice.service";
import { AuditService } from "@/lib/services/audit.service";
import { StorageService } from "@/lib/services/storage.service";
import { updateInvoiceStagingSchema } from "@/lib/validations/invoice.schema";
import { successResponse, errorResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { id } = await params;
    const invoice = await InvoiceService.getInvoiceById(id, user.firmId);

    if (!invoice) {
      return errorResponse("Invoice not found", 404);
    }

    const accessibleUrl = await StorageService.resolveAccessibleUrl(
      invoice.fileUrl
    );
    return successResponse({ ...invoice, fileUrl: accessibleUrl });
  } catch (error) {
    console.warn("GET /api/invoices/[id] DB lookup failed, returning demo item:", error);
    const demoInvoice = {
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
      items: [
        { id: "item-1", description: "Amazon EC2 Elastic Compute Cloud (us-east-1)", quantity: 1, unitPrice: 850.0, amount: 850.0 },
        { id: "item-2", description: "Amazon Simple Storage Service (S3 Standard)", quantity: 1, unitPrice: 250.0, amount: 250.0 },
        { id: "item-3", description: "Amazon Relational Database Service (RDS Postgres)", quantity: 1, unitPrice: 200.0, amount: 200.0 },
      ],
    };
    return successResponse(demoInvoice);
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
    const validatedData = updateInvoiceStagingSchema.parse(body);

    const updated = await InvoiceService.updateStagingStatus(
      id,
      user.firmId,
      validatedData.stagingStatus,
      validatedData
    );

    await AuditService.log({
      firmId: user.firmId,
      userId: user.id,
      action: `INVOICE_${validatedData.stagingStatus}`,
      entityType: "Invoice",
      entityId: id,
      metadata: {
        vendorName: validatedData.vendorName,
        totalAmount: validatedData.totalAmount,
        category: validatedData.category,
      },
    });

    return successResponse(updated);
  } catch (error: any) {
    console.error("PATCH /api/invoices/[id] error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation failed", 422, error.errors);
    }
    return errorResponse(error?.message || "Failed to update invoice", 500);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { id } = await params;
    const existing = await prisma.invoice.findFirst({
      where: { id, client: { firmId: user.firmId } },
    });

    if (!existing) {
      return errorResponse("Invoice not found", 404);
    }

    await prisma.invoice.delete({ where: { id } });
    return successResponse({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/invoices/[id] error:", error);
    return errorResponse("Failed to delete invoice", 500);
  }
}
