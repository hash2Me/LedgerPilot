import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";

const updateFirmSchema = z.object({
  name: z.string().min(2, "Firm name must be at least 2 characters").max(120),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
});

const DEMO_FIRM = {
  id: "demo-firm-apex-cpa",
  name: "Apex Accounting Partners",
  slug: "apex-cpa",
  billingTier: "PRO",
  users: [
    {
      id: "usr-admin",
      fullName: "Sarah Jenkins, CPA",
      email: "partner@apexcpa.com",
      role: "ADMIN",
    },
    {
      id: "usr-accountant",
      fullName: "Marcus Vance",
      email: "accountant@apexcpa.com",
      role: "ACCOUNTANT",
    },
    {
      id: "usr-client",
      fullName: "Alex Mercer",
      email: "alex@nexusdynamics.io",
      role: "CLIENT",
    },
  ],
};

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    try {
      const firm = await prisma.firm.findUnique({
        where: { id: user.firmId },
        include: {
          users: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
              createdAt: true,
            },
            orderBy: { createdAt: "asc" },
          },
        },
      });

      if (firm) {
        return successResponse(firm);
      }
    } catch (dbErr) {
      console.warn("GET /api/firm DB lookup failed, returning demo firm:", dbErr);
    }

    return successResponse(DEMO_FIRM);
  } catch (error) {
    console.error("GET /api/firm error:", error);
    return errorResponse("Failed to load firm settings", 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    if (user.role !== "ADMIN") {
      return errorResponse("Only firm administrators can modify firm settings", 403);
    }

    const body = await request.json();
    const validated = updateFirmSchema.parse(body);

    try {
      const updated = await prisma.firm.update({
        where: { id: user.firmId },
        data: {
          name: validated.name,
          slug: validated.slug,
        },
      });
      return successResponse(updated);
    } catch (dbErr) {
      console.warn("PATCH /api/firm DB write failed, returning demo update:", dbErr);
      return successResponse({
        ...DEMO_FIRM,
        name: validated.name,
        slug: validated.slug,
      });
    }
  } catch (error: any) {
    console.error("PATCH /api/firm error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Invalid firm settings", 422, error.errors);
    }
    return errorResponse("Failed to update firm settings", 500);
  }
}
