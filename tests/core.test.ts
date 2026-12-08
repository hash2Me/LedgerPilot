import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit } from "../src/lib/rate-limit";
import { AiExtractorService } from "../src/lib/services/ai-extractor.service";
import { resolveScopedClientIds } from "../src/lib/client-scope";

describe("Rate limiter", () => {
  it("allows requests within limit and blocks once exceeded", () => {
    const key = `test-rate-${Date.now()}`;
    const first = checkRateLimit(key, { limit: 2, windowMs: 60_000 });
    const second = checkRateLimit(key, { limit: 2, windowMs: 60_000 });
    const third = checkRateLimit(key, { limit: 2, windowMs: 60_000 });

    assert.equal(first.allowed, true);
    assert.equal(first.remaining, 1);
    assert.equal(second.allowed, true);
    assert.equal(second.remaining, 0);
    assert.equal(third.allowed, false);
    assert.ok(third.retryAfterSeconds >= 1);
  });
});

describe("PDF text extraction", () => {
  it("extracts readable text literals from PDF Tj operators", () => {
    const mockPdf = Buffer.from(
      "%PDF-1.4\nBT (Amazon Web Services) Tj (Total $1420.50) Tj ET\n%%EOF",
      "latin1"
    );
    const extracted = AiExtractorService.extractTextFromPdfBuffer(mockPdf);
    assert.match(extracted, /Amazon Web Services/);
    assert.match(extracted, /Total \$1420\.50/);
  });
});

describe("RBAC client scoping (demo mode)", () => {
  it("grants unrestricted access to ADMIN", async () => {
    const scoped = await resolveScopedClientIds({
      id: "usr-admin",
      email: "partner@apexcpa.com",
      firmId: "demo-firm-apex-cpa",
      role: "ADMIN",
    });
    assert.equal(scoped, undefined);
  });

  it("scopes ACCOUNTANT to assigned clients only", async () => {
    const scoped = await resolveScopedClientIds({
      id: "usr-accountant",
      email: "accountant@apexcpa.com",
      firmId: "demo-firm-apex-cpa",
      role: "ACCOUNTANT",
    });
    assert.deepEqual(scoped, ["c-1", "c-3"]);
  });

  it("scopes CLIENT to their single client record", async () => {
    const scoped = await resolveScopedClientIds({
      id: "usr-client",
      email: "alex@nexusdynamics.io",
      firmId: "demo-firm-apex-cpa",
      role: "CLIENT",
    });
    assert.deepEqual(scoped, ["c-1"]);
  });
});
