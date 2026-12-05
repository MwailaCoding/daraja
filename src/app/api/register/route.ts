import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, extractClientIp } from "@/lib/rate-limit";
import { validateAndNormalizeRegistration } from "@/lib/validation";

const DUPLICATE_ERROR_MESSAGE =
  "This email address or phone number has already been used to register.";

const INTERNAL_ERROR_MESSAGE =
  "We could not complete your registration right now. Please try again in a moment.";

const JSON_HEADERS = {
  "Cache-Control": "no-store",
};

function isPrismaUniqueViolation(error: unknown): boolean {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return true;
  }
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function POST(request: NextRequest) {
  try {
    // 1. Guard content type and payload size
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return NextResponse.json(
        { error: "Request must be sent as JSON." },
        { status: 400, headers: JSON_HEADERS }
      );
    }

    const contentLength = Number.parseInt(
      request.headers.get("content-length") ?? "0",
      10
    );
    if (Number.isFinite(contentLength) && contentLength > 10_000) {
      return NextResponse.json(
        { error: "Request payload is too large." },
        { status: 400, headers: JSON_HEADERS }
      );
    }

    // 2. Enforce PostgreSQL-backed rate limit before heavy processing
    const clientIp = extractClientIp(request.headers);
    const rateLimit = await checkRateLimit(clientIp);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many registration attempts from this connection. Please wait a moment and try again.",
        },
        {
          status: 429,
          headers: {
            ...JSON_HEADERS,
            "Retry-After": String(rateLimit.retryAfterSeconds),
          },
        }
      );
    }

    // 3. Parse JSON body safely
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400, headers: JSON_HEADERS }
      );
    }

    // 4. Server-side Zod validation & normalization
    const validated = validateAndNormalizeRegistration(body);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            validated.fieldErrors.form ??
            "Please check the highlighted fields and try again.",
          fieldErrors: validated.fieldErrors,
        },
        { status: 400, headers: JSON_HEADERS }
      );
    }

    const {
      fullName,
      phoneNumber,
      normalizedPhone,
      email,
      normalizedEmail,
      newsletterConsent,
      photoConsent,
    } = validated.data;

    // 5. Explicit duplicate check using normalized email and normalized phone
    const existing = await prisma.attendee.findFirst({
      where: {
        OR: [{ normalizedEmail }, { normalizedPhone }],
      },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: DUPLICATE_ERROR_MESSAGE },
        { status: 409, headers: JSON_HEADERS }
      );
    }

    // 6. Save attendee with server-generated UTC consent timestamps
    const now = new Date();
    const attendee = await prisma.attendee.create({
      data: {
        fullName,
        phoneNumber,
        normalizedPhone,
        email,
        normalizedEmail,
        newsletterConsent,
        newsletterConsentAt: newsletterConsent ? now : null,
        photoConsent,
        photoConsentAt: photoConsent ? now : null,
        registeredAt: now,
      },
      select: {
        fullName: true,
        newsletterConsent: true,
        photoConsent: true,
        registeredAt: true,
      },
    });

    return NextResponse.json(
      {
        message: "Registration successful.",
        registration: {
          fullName: attendee.fullName,
          newsletterConsent: attendee.newsletterConsent,
          photoConsent: attendee.photoConsent,
          registeredAt: attendee.registeredAt.toISOString(),
        },
      },
      { status: 201, headers: JSON_HEADERS }
    );
  } catch (error) {
    // 7. Handle concurrent race-condition unique constraint violation gracefully
    if (isPrismaUniqueViolation(error)) {
      return NextResponse.json(
        { error: DUPLICATE_ERROR_MESSAGE },
        { status: 409, headers: JSON_HEADERS }
      );
    }

    // Never expose raw DB errors, stack traces, or secrets
    const safeErrorCode =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "UNEXPECTED_ERROR";
    console.error(`[POST /api/register] Registration failed (${safeErrorCode})`);

    return NextResponse.json(
      { error: INTERNAL_ERROR_MESSAGE },
      { status: 500, headers: JSON_HEADERS }
    );
  }
}
