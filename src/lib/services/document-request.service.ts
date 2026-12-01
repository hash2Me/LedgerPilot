import { prisma } from "@/lib/prisma";
import {
  CreateDocumentRequestInput,
  UpdateDocumentRequestInput,
  DocumentRequestStatusType,
} from "@/lib/validations/document-request.schema";
import { Prisma } from "@prisma/client";

export class DocumentRequestService {
  /**
   * List document requests scoped to a firm, with optional status/client/search filters
   */
  static async getRequests(
    firmId: string,
    options?: {
      clientId?: string;
      status?: DocumentRequestStatusType;
      search?: string;
    }
  ) {
    const where: Prisma.DocumentRequestWhereInput = {
      client: { firmId },
      ...(options?.clientId ? { clientId: options.clientId } : {}),
      ...(options?.status ? { status: options.status } : {}),
      ...(options?.search
        ? {
            OR: [
              { title: { contains: options.search, mode: "insensitive" } },
              { description: { contains: options.search, mode: "insensitive" } },
              {
                client: {
                  companyName: { contains: options.search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };

    return prisma.documentRequest.findMany({
      where,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: {
        client: {
          select: { id: true, companyName: true, taxEntity: true },
        },
        requestedBy: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  }

  /**
   * Retrieve a single document request with firm-level ownership check
   */
  static async getRequestById(id: string, firmId: string) {
    return prisma.documentRequest.findFirst({
      where: {
        id,
        client: { firmId },
      },
      include: {
        client: {
          select: { id: true, companyName: true, taxEntity: true },
        },
        requestedBy: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  }

  /**
   * Create a new document request for a client in the firm
   */
  static async createRequest(
    firmId: string,
    requestedById: string,
    input: CreateDocumentRequestInput
  ) {
    const client = await prisma.client.findFirst({
      where: { id: input.clientId, firmId },
    });

    if (!client) {
      throw new Error("Client not found or does not belong to this firm");
    }

    return prisma.documentRequest.create({
      data: {
        clientId: input.clientId,
        requestedById,
        title: input.title,
        description: input.description || null,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        status: "REQUESTED",
      },
      include: {
        client: {
          select: { id: true, companyName: true, taxEntity: true },
        },
        requestedBy: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  }

  /**
   * Update document request status, metadata, or submitted file URL
   */
  static async updateRequest(
    id: string,
    firmId: string,
    input: UpdateDocumentRequestInput
  ) {
    const existing = await prisma.documentRequest.findFirst({
      where: { id, client: { firmId } },
    });

    if (!existing) {
      throw new Error("Document request not found or unauthorized");
    }

    return prisma.documentRequest.update({
      where: { id },
      data: {
        ...(input.status ? { status: input.status } : {}),
        ...(input.title ? { title: input.title } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.dueDate !== undefined
          ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
          : {}),
        ...(input.submittedFileUrl !== undefined
          ? { submittedFileUrl: input.submittedFileUrl }
          : {}),
      },
      include: {
        client: {
          select: { id: true, companyName: true, taxEntity: true },
        },
        requestedBy: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  }

  /**
   * Delete a document request
   */
  static async deleteRequest(id: string, firmId: string) {
    const existing = await prisma.documentRequest.findFirst({
      where: { id, client: { firmId } },
    });

    if (!existing) {
      throw new Error("Document request not found or unauthorized");
    }

    await prisma.documentRequest.delete({ where: { id } });
    return true;
  }
}
