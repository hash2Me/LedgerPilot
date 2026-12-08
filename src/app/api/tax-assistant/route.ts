import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { taxAssistantRequestSchema } from "@/lib/validations/tax-assistant.schema";
import { TaxAssistantService } from "@/lib/services/tax-assistant.service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";

export const maxDuration = 45;

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const rateLimit = checkRateLimit(`tax-assistant:${user.id}`, {
      limit: 30,
      windowMs: 60_000,
    });
    if (!rateLimit.allowed) {
      return errorResponse(
        `Assistant rate limit exceeded. Try again in ${rateLimit.retryAfterSeconds}s.`,
        429
      );
    }

    const body = await request.json();
    const validated = taxAssistantRequestSchema.parse(body);

    const reply = await TaxAssistantService.answerQuestion(validated);
    return successResponse(reply);
  } catch (error: any) {
    console.error("POST /api/tax-assistant error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Invalid inquiry payload", 422, error.errors);
    }
    return errorResponse("Failed to generate tax guidance", 500);
  }
}
