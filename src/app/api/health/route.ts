import { prisma } from "@/lib/prisma";
import { successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  let databaseConnected = false;
  let databaseMessage = "Running in demo fallback mode (configure DATABASE_URL for PostgreSQL)";

  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseConnected = true;
    databaseMessage = "Connected to PostgreSQL";
  } catch {
    databaseConnected = false;
  }

  const openaiConfigured =
    Boolean(process.env.OPENAI_API_KEY) &&
    !process.env.OPENAI_API_KEY?.includes("your-openai-api-key");

  const groqConfigured =
    Boolean(process.env.GROQ_API_KEY) &&
    !process.env.GROQ_API_KEY?.includes("your-groq-api-key");

  return successResponse({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      database: {
        connected: databaseConnected,
        provider: "postgresql",
        message: databaseMessage,
      },
      auth: {
        configured: Boolean(process.env.NEXTAUTH_SECRET),
      },
      aiVisionOcr: {
        configured: openaiConfigured,
        mode: openaiConfigured ? "openai-gpt4o" : "demo-extractor",
      },
      voiceStt: {
        configured: groqConfigured || openaiConfigured,
        mode: groqConfigured
          ? "groq-whisper-large-v3"
          : openaiConfigured
          ? "openai-whisper"
          : "demo-transcriber",
      },
    },
  });
}
