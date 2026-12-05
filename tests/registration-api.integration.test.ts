import fs from "fs";
import path from "path";
import crypto from "crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashClientKey } from "@/lib/rate-limit";
import { POST } from "@/app/api/register/route";

const TEST_RUN_ID = crypto.randomBytes(4).toString("hex");
const createdEmails: string[] = [];
const usedIps: string[] = [];

function uniqueEmail(tag: string): string {
  const email = `test.${tag}.${TEST_RUN_ID}@daraja-test.invalid`;
  createdEmails.push(email);
  return email;
}

// Generates valid Kenyan test numbers in the 0799xxxxxx range unique per call
let phoneCounter = 100000 + (parseInt(TEST_RUN_ID.slice(0, 4), 16) % 800000);
function uniquePhone(format: "07" | "+2547" | "01" | "+2541" = "+2547"): {
  input: string;
  normalized: string;
} {
  phoneCounter += 1;
  const suffix = String(phoneCounter).padStart(8, "0").slice(-8);
  if (format === "07") {
    return { input: `07${suffix}`, normalized: `+2547${suffix}` };
  }
  if (format === "01") {
    return { input: `01${suffix}`, normalized: `+2541${suffix}` };
  }
  if (format === "+2541") {
    return { input: `+2541${suffix}`, normalized: `+2541${suffix}` };
  }
  return { input: `+2547${suffix}`, normalized: `+2547${suffix}` };
}

function makeRequest(
  payload: unknown,
  ip = `198.51.100.${(usedIps.length % 200) + 1}`,
  contentType = "application/json"
): NextRequest {
  usedIps.push(ip);
  return new NextRequest("https://example.com/api/register", {
    method: "POST",
    headers: {
      "content-type": contentType,
      "x-forwarded-for": ip,
    },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
}

describe("Live PrimeCloud PostgreSQL, API & Security Integration Tests", () => {
  beforeAll(async () => {
    // Verify real PostgreSQL connection
    const result = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    expect(result[0]?.ok).toBe(1);
  });

  afterAll(async () => {
    // Clean up all synthetic test records so zero fake attendees remain in production DB
    if (createdEmails.length > 0) {
      await prisma.attendee.deleteMany({
        where: { normalizedEmail: { in: createdEmails } },
      });
    }
    const uniqueIpHashes = Array.from(new Set(usedIps)).map(hashClientKey);
    if (uniqueIpHashes.length > 0) {
      await prisma.rateLimitEntry.deleteMany({
        where: { key: { in: uniqueIpHashes } },
      });
    }
    await prisma.$disconnect();
  });

  describe("Database schema, constraints & migrations", () => {
    it("confirms attendees and rate_limit_entries tables and Prisma migrations exist", async () => {
      const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name IN ('attendees', 'rate_limit_entries', '_prisma_migrations')
      `;
      const names = tables.map((t) => t.table_name);
      expect(names).toContain("attendees");
      expect(names).toContain("rate_limit_entries");
      expect(names).toContain("_prisma_migrations");
    });

    it("enforces database-level CHECK constraint preventing consent=true with null timestamp", async () => {
      const phone = uniquePhone("+2547");
      const email = uniqueEmail("db-check");

      await expect(
        prisma.attendee.create({
          data: {
            fullName: "Constraint Check",
            phoneNumber: phone.input,
            normalizedPhone: phone.normalized,
            email,
            normalizedEmail: email,
            newsletterConsent: true,
            newsletterConsentAt: null,
            photoConsent: false,
            photoConsentAt: null,
          },
        })
      ).rejects.toThrow();
    });
  });

  describe("Registration API scenarios", () => {
    it("registers an attendee successfully with both consent fields unchecked", async () => {
      const phone = uniquePhone("07");
      const rawEmail = `  ${uniqueEmail("none").toUpperCase()}  `;
      const expectedEmail = rawEmail.trim().toLowerCase();

      const res = await POST(
        makeRequest({
          fullName: "  Amina Wanjiku  ",
          phoneNumber: phone.input,
          email: rawEmail,
          newsletterConsent: false,
          photoConsent: false,
        })
      );

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.registration.fullName).toBe("Amina Wanjiku");
      expect(body.registration.newsletterConsent).toBe(false);
      expect(body.registration.photoConsent).toBe(false);

      const saved = await prisma.attendee.findUnique({
        where: { normalizedEmail: expectedEmail },
      });
      expect(saved).not.toBeNull();
      expect(saved?.normalizedPhone).toBe(phone.normalized);
      expect(saved?.normalizedEmail).toBe(expectedEmail);
      expect(saved?.newsletterConsent).toBe(false);
      expect(saved?.newsletterConsentAt).toBeNull();
      expect(saved?.photoConsent).toBe(false);
      expect(saved?.photoConsentAt).toBeNull();
      expect(saved?.registeredAt).toBeInstanceOf(Date);
    });

    it("stores newsletter consent timestamp only when newsletter consent is checked", async () => {
      const phone = uniquePhone("01");
      const email = uniqueEmail("newsletter-only");

      const res = await POST(
        makeRequest({
          fullName: "Brian Kamau",
          phoneNumber: phone.input,
          email,
          newsletterConsent: true,
          photoConsent: false,
        })
      );
      expect(res.status).toBe(201);

      const saved = await prisma.attendee.findUnique({
        where: { normalizedEmail: email },
      });
      expect(saved?.newsletterConsent).toBe(true);
      expect(saved?.newsletterConsentAt).toBeInstanceOf(Date);
      expect(saved?.photoConsent).toBe(false);
      expect(saved?.photoConsentAt).toBeNull();
    });

    it("stores photography consent timestamp only when photo consent is checked", async () => {
      const phone = uniquePhone("+2541");
      const email = uniqueEmail("photo-only");

      const res = await POST(
        makeRequest({
          fullName: "Faith Njeri",
          phoneNumber: phone.input,
          email,
          newsletterConsent: false,
          photoConsent: true,
        })
      );
      expect(res.status).toBe(201);

      const saved = await prisma.attendee.findUnique({
        where: { normalizedEmail: email },
      });
      expect(saved?.newsletterConsent).toBe(false);
      expect(saved?.newsletterConsentAt).toBeNull();
      expect(saved?.photoConsent).toBe(true);
      expect(saved?.photoConsentAt).toBeInstanceOf(Date);
    });

    it("stores both consent timestamps when both consents are checked", async () => {
      const phone = uniquePhone("+2547");
      const email = uniqueEmail("both-consents");

      const res = await POST(
        makeRequest({
          fullName: "Samuel Ochieng",
          phoneNumber: phone.input,
          email,
          newsletterConsent: true,
          photoConsent: true,
        })
      );
      expect(res.status).toBe(201);

      const saved = await prisma.attendee.findUnique({
        where: { normalizedEmail: email },
      });
      expect(saved?.newsletterConsent).toBe(true);
      expect(saved?.newsletterConsentAt).toBeInstanceOf(Date);
      expect(saved?.photoConsent).toBe(true);
      expect(saved?.photoConsentAt).toBeInstanceOf(Date);
    });

    it("rejects missing full name with 400", async () => {
      const phone = uniquePhone("07");
      const res = await POST(
        makeRequest({
          fullName: "   ",
          phoneNumber: phone.input,
          email: uniqueEmail("missing-name"),
        })
      );
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.fieldErrors?.fullName).toBeDefined();
    });

    it("rejects invalid email with 400", async () => {
      const phone = uniquePhone("07");
      const res = await POST(
        makeRequest({
          fullName: "Grace Muthoni",
          phoneNumber: phone.input,
          email: "not-a-valid-email",
        })
      );
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.fieldErrors?.email).toBeDefined();
    });

    it("rejects invalid phone number with 400", async () => {
      const res = await POST(
        makeRequest({
          fullName: "Grace Muthoni",
          phoneNumber: "0712345",
          email: uniqueEmail("invalid-phone"),
        })
      );
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.fieldErrors?.phoneNumber).toBeDefined();
    });

    it("blocks duplicate email (case-insensitive) with 409 without modifying original record", async () => {
      const phone1 = uniquePhone("+2547");
      const phone2 = uniquePhone("+2547");
      const email = uniqueEmail("dup-email");

      const first = await POST(
        makeRequest({
          fullName: "Original Attendee",
          phoneNumber: phone1.input,
          email,
          newsletterConsent: false,
          photoConsent: false,
        })
      );
      expect(first.status).toBe(201);

      const second = await POST(
        makeRequest({
          fullName: "Duplicate Attempt",
          phoneNumber: phone2.input,
          email: email.toUpperCase(),
          newsletterConsent: true,
          photoConsent: true,
        })
      );
      expect(second.status).toBe(409);
      const body = await second.json();
      expect(body.error).toBe(
        "This email address or phone number has already been used to register."
      );

      // Original record and consents must remain untouched
      const original = await prisma.attendee.findUnique({
        where: { normalizedEmail: email },
      });
      expect(original?.fullName).toBe("Original Attendee");
      expect(original?.newsletterConsent).toBe(false);
      expect(original?.photoConsent).toBe(false);
    });

    it("blocks duplicate phone across different formats (07... vs +2547...) with 409", async () => {
      const phone = uniquePhone("07");
      const email1 = uniqueEmail("dup-phone-1");
      const email2 = uniqueEmail("dup-phone-2");

      const first = await POST(
        makeRequest({
          fullName: "First User",
          phoneNumber: phone.input, // 07...
          email: email1,
        })
      );
      expect(first.status).toBe(201);

      const second = await POST(
        makeRequest({
          fullName: "Second User",
          phoneNumber: phone.normalized, // +2547...
          email: email2,
        })
      );
      expect(second.status).toBe(409);
      const body = await second.json();
      expect(body.error).toBe(
        "This email address or phone number has already been used to register."
      );
    });

    it("handles concurrent repeated submissions safely (one 201, one 409)", async () => {
      const phone = uniquePhone("+2547");
      const email = uniqueEmail("concurrent");

      const [resA, resB] = await Promise.all([
        POST(
          makeRequest({
            fullName: "Concurrent Attendee",
            phoneNumber: phone.input,
            email,
          })
        ),
        POST(
          makeRequest({
            fullName: "Concurrent Attendee",
            phoneNumber: phone.input,
            email,
          })
        ),
      ]);

      const statuses = [resA.status, resB.status].sort();
      expect(statuses).toEqual([201, 409]);
    });

    it("returns a safe 500 with no database details when database is unavailable", async () => {
      const findFirstSpy = vi
        .spyOn(prisma.attendee, "findFirst")
        .mockRejectedValueOnce(
          new Error(
            "Can't reach database server at gateway.primecloud.cloud:32561 with credentials secret_password"
          )
        );

      const phone = uniquePhone("+2547");
      const res = await POST(
        makeRequest({
          fullName: "Outage Test",
          phoneNumber: phone.input,
          email: uniqueEmail("db-down"),
        })
      );

      findFirstSpy.mockRestore();

      expect(res.status).toBe(500);
      const rawText = await res.text();
      expect(rawText).not.toContain("primecloud");
      expect(rawText).not.toContain("secret_password");
      expect(rawText).not.toContain("prisma");
      expect(rawText).toContain("could not complete your registration");
    });
  });

  describe("Security & Rate Limiting Tests", () => {
    it("enforces rate limiting and returns 429 with Retry-After header", async () => {
      const prevMax = process.env.RATE_LIMIT_MAX_REQUESTS;
      process.env.RATE_LIMIT_MAX_REQUESTS = "2";
      const rateLimitIp = `203.0.113.${(parseInt(TEST_RUN_ID.slice(0, 2), 16) % 200) + 10}`;

      try {
        // 1st and 2nd requests hit validation (400), consuming 2 tokens
        const r1 = await POST(makeRequest({ fullName: "" }, rateLimitIp));
        const r2 = await POST(makeRequest({ fullName: "" }, rateLimitIp));
        const r3 = await POST(makeRequest({ fullName: "" }, rateLimitIp));

        expect(r1.status).toBe(400);
        expect(r2.status).toBe(400);
        expect(r3.status).toBe(429);
        expect(Number(r3.headers.get("retry-after"))).toBeGreaterThan(0);
      } finally {
        if (prevMax === undefined) {
          delete process.env.RATE_LIMIT_MAX_REQUESTS;
        } else {
          process.env.RATE_LIMIT_MAX_REQUESTS = prevMax;
        }
      }
    });

    it("exposes no GET handler on /api/register and no public attendee listing route", async () => {
      const routeModule = await import("@/app/api/register/route");
      expect("GET" in routeModule).toBe(false);
      expect("DELETE" in routeModule).toBe(false);
      expect("PUT" in routeModule).toBe(false);

      const apiDir = path.resolve(process.cwd(), "src/app/api");
      const entries = fs.readdirSync(apiDir);
      expect(entries).toEqual(["register"]);
    });

    it("never references DATABASE_URL or NEXT_PUBLIC_DATABASE_URL in client components", () => {
      const clientFiles = [
        "src/components/EventRegistrationPage.tsx",
        "src/components/RegistrationForm.tsx",
        "src/components/SuccessConfirmation.tsx",
        "src/components/PrivacyNoticeModal.tsx",
        "src/config/event.ts",
      ];

      for (const rel of clientFiles) {
        const content = fs.readFileSync(
          path.resolve(process.cwd(), rel),
          "utf8"
        );
        expect(content).not.toContain("DATABASE_URL");
        expect(content).not.toContain("prisma");
      }
    });
  });
});
