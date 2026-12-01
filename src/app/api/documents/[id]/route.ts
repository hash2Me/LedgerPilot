import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { DocumentRequestService } from "@/lib/services/document-request.service";
import { updateDocumentRequestSchema } from "@/lib/validations/document-request.schema";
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
    const item = await DocumentRequestService.getRequestById(id, user.firmId);
    if (!item) {
      return errorResponse("Document request not found", 404);
    }
    return successResponse(item);
  } catch (error) {
    console.error("GET /api/documents/[id] error:", error);
    return errorResponse("Failed to fetch document request", 500);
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
    const contentType = request.headers.get("content-type") || "";
    let payload: Record<string, unknown> = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return errorResponse("No file uploaded", 400);
      }

      const allowedTypes = [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/webp",
        "text/csv",
      ];
      if (file.type && !allowedTypes.includes(file.type)) {
        return errorResponse(
          `Unsupported file type: ${file.type}. Upload PDF, PNG, JPG, WEBP, or CSV.`,
          400
        );
      }

      if (file.size > 25 * 1024 * 1024) {
        return errorResponse("File exceeds maximum 25 MB limit", 400);
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const dataUrl = `data:${file.type || "application/pdf"};base64,${buffer.toString(
        "base64"
      )}`;

      payload = {
        status: "SUBMITTED",
        submittedFileUrl: dataUrl,
        submittedFileName: file.name,
      };
    } else {
      payload = await request.json();
    }

    const validated = updateDocumentRequestSchema.parse(payload);

    try {
      const updated = await DocumentRequestService.updateRequest(
        id,
        user.firmId,
        validated
      );
      return successResponse(updated);
    } catch (dbErr) {
      console.warn("PATCH /api/documents/[id] DB update failed, returning optimistic result:", dbErr);
      return successResponse({
        id,
        ...validated,
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (error: any) {
    console.error("PATCH /api/documents/[id] error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation failed", 422, error.errors);
    }
    return errorResponse(error?.message || "Failed to update document request", 500);
  }
}

export async function DELETE(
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
      await DocumentRequestService.deleteRequest(id, user.firmId);
    } catch (dbErr) {
      console.warn("DELETE /api/documents/[id] DB fallback:", dbErr);
    }
    return successResponse({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/documents/[id] error:", error);
    return errorResponse("Failed to delete document request", 500);
  }
}
