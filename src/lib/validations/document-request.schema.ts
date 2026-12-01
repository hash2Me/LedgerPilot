import { z } from "zod";

export const DocumentRequestStatusEnum = z.enum([
  "REQUESTED",
  "SUBMITTED",
  "VERIFIED",
]);

export const createDocumentRequestSchema = z.object({
  clientId: z.string().min(1, "Client is required"),
  title: z
    .string()
    .min(2, "Title must be at least 2 characters")
    .max(160, "Title cannot exceed 160 characters"),
  description: z.string().max(2000).optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

export const updateDocumentRequestSchema = z.object({
  status: DocumentRequestStatusEnum.optional(),
  title: z.string().min(2).max(160).optional(),
  description: z.string().max(2000).optional().nullable(),
  dueDate: z.string().optional().nullable(),
  submittedFileUrl: z.string().optional().nullable(),
  submittedFileName: z.string().optional().nullable(),
});

export type DocumentRequestStatusType = z.infer<typeof DocumentRequestStatusEnum>;
export type CreateDocumentRequestInput = z.infer<typeof createDocumentRequestSchema>;
export type UpdateDocumentRequestInput = z.infer<typeof updateDocumentRequestSchema>;
