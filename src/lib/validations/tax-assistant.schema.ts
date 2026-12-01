import { z } from "zod";

export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

export const taxAssistantRequestSchema = z.object({
  message: z
    .string()
    .min(1, "Please enter a question")
    .max(2000, "Question cannot exceed 2000 characters"),
  clientEntity: z
    .enum(["LLC", "S_CORP", "C_CORP", "SOLE_PROP", "PARTNERSHIP"])
    .optional(),
  clientName: z.string().max(120).optional(),
  history: z.array(chatMessageSchema).max(12).optional().default([]),
});

export type TaxAssistantMessage = z.infer<typeof chatMessageSchema>;
export type TaxAssistantRequest = z.infer<typeof taxAssistantRequestSchema>;
