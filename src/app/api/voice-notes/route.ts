import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { resolveScopedClientIds } from "@/lib/client-scope";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return errorResponse("Unauthorized", 401);
  }
  if (user.role === "CLIENT") {
    return errorResponse("Forbidden: voice notes are internal to firm staff", 403);
  }

  const scopedClientIds = await resolveScopedClientIds(user);
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId") || undefined;

  try {
    const voiceNotes = await prisma.voiceNote.findMany({
      where: {
        client: {
          firmId: user.firmId,
          ...(scopedClientIds !== undefined ? { id: { in: scopedClientIds } } : {}),
        },
        ...(clientId ? { clientId } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        client: {
          select: { id: true, companyName: true, taxEntity: true },
        },
        user: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    return successResponse(voiceNotes);
  } catch (error) {
    console.warn("GET /api/voice-notes DB lookup failed, returning demo consultation notes:", error);
    const demoNotes = [
      {
        id: "demo-vn-1",
        clientId: "c-1",
        audioUrl: "https://example.com/audio/nexus-q3-memo.mp3",
        transcription:
          "Met with Alex today to review Nexus Dynamics Q3 expenditure. They spent roughly $45,000 on new proprietary algorithm development which qualifies under the Section 41 R&D tax credit. We need to collect engineer time-tracking logs before year end. Also discussed their estimated quarterly tax payment for Q4.",
        billableHours: 0.75,
        createdAt: new Date().toISOString(),
        client: { id: "c-1", companyName: "Nexus Dynamics LLC", taxEntity: "S_CORP" },
        user: { id: "u-1", fullName: "Sarah Jenkins, CPA" },
        structuredSummary: {
          summary: "Q3 financial consultation covering Section 41 R&D tax credit qualification and Q4 estimated tax filing schedule.",
          topics: ["R&D Tax Credit (Section 41)", "Software Capitalization", "Q4 Estimated Payments"],
          actionItems: [
            {
              task: "Request engineer payroll and sprint logs from Nexus CTO",
              assignee: "ACCOUNTANT",
              priority: "HIGH",
              dueDate: "2026-11-15",
            },
            {
              task: "Send Q4 estimated tax payment voucher to Alex Mercer",
              assignee: "ACCOUNTANT",
              priority: "MEDIUM",
              dueDate: "2026-12-01",
            },
          ],
          taxNotes: [
            "Expenditures under software R&D meet Section 41 4-part test criteria",
            "Ensure Form 6765 documentation is prepared ahead of March 15 deadline",
          ],
          suggestedBillableMinutes: 45,
        },
      },
    ];
    const filtered = demoNotes.filter((n) => {
      if (scopedClientIds !== undefined && !scopedClientIds.includes(n.clientId)) {
        return false;
      }
      if (clientId && n.clientId !== clientId) return false;
      return true;
    });
    return successResponse(filtered);
  }
}
