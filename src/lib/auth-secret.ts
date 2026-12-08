/**
 * Centralized auth secret & demo-mode configuration helpers.
 */

const DEV_FALLBACK_SECRET = "ledgerpilot-super-secret-jwt-key-2026-development";

export function getAuthSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret;
  }

  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    throw new Error(
      "NEXTAUTH_SECRET environment variable is required in production."
    );
  }

  return DEV_FALLBACK_SECRET;
}

export function isDemoModeEnabled(): boolean {
  return (
    process.env.ENABLE_DEMO_MODE === "true" ||
    process.env.NODE_ENV !== "production"
  );
}
