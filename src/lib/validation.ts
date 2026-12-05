import { z } from "zod";

const NAME_PATTERN = /^[\p{L}\p{M}]+(?:(?:\.?\s+|['’-])[\p{L}\p{M}]+)*\.?$/u;

export function normalizeFullName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * Validates and normalizes Kenyan mobile numbers to E.164 (+254XXXXXXXXX).
 * Supported inputs (spaces, hyphens, and parentheses are tolerated while typing):
 * - +2547XXXXXXXX / +2541XXXXXXXX
 * - 2547XXXXXXXX  / 2541XXXXXXXX
 * - 07XXXXXXXX    / 01XXXXXXXX
 */
export function normalizeKenyanPhone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s()-]+/g, "");
  if (!cleaned) return null;

  const plus254 = /^\+254([17]\d{8})$/.exec(cleaned);
  if (plus254) {
    return `+254${plus254[1]}`;
  }

  const bare254 = /^254([17]\d{8})$/.exec(cleaned);
  if (bare254) {
    return `+254${bare254[1]}`;
  }

  const localZero = /^0([17]\d{8})$/.exec(cleaned);
  if (localZero) {
    return `+254${localZero[1]}`;
  }

  return null;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export const registrationInputSchema = z.object({
  fullName: z
    .string({ required_error: "Please enter your full name." })
    .transform(normalizeFullName)
    .refine((val) => val.length >= 2, {
      message: "Please enter your full name (at least 2 characters).",
    })
    .refine((val) => val.length <= 120, {
      message: "Full name must be 120 characters or fewer.",
    })
    .refine((val) => NAME_PATTERN.test(val), {
      message:
        "Full name may only contain letters, spaces, hyphens, and apostrophes.",
    }),

  phoneNumber: z
    .string({ required_error: "Please enter your phone number." })
    .trim()
    .min(1, "Please enter your phone number.")
    .max(32, "Phone number is too long.")
    .refine((val) => normalizeKenyanPhone(val) !== null, {
      message:
        "Enter a valid Kenyan phone number (e.g. 0712 345 678, 0112 345 678, or +254712345678).",
    }),

  email: z
    .string({ required_error: "Please enter your email address." })
    .trim()
    .min(1, "Please enter your email address.")
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address."),

  newsletterConsent: z.boolean().optional().default(false),
  photoConsent: z.boolean().optional().default(false),

  // Invisible honeypot field — must remain blank for legitimate human users
  website: z.string().max(0, "Invalid submission.").optional().default(""),
});

export type RegistrationInput = z.input<typeof registrationInputSchema>;
export type ValidatedRegistration = z.output<typeof registrationInputSchema>;

export interface NormalizedRegistrationPayload {
  fullName: string;
  phoneNumber: string;
  normalizedPhone: string;
  email: string;
  normalizedEmail: string;
  newsletterConsent: boolean;
  photoConsent: boolean;
}

export function validateAndNormalizeRegistration(input: unknown):
  | { success: true; data: NormalizedRegistrationPayload }
  | {
      success: false;
      fieldErrors: Partial<
        Record<"fullName" | "phoneNumber" | "email" | "form", string>
      >;
    } {
  const parsed = registrationInputSchema.safeParse(input);

  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    const fieldErrors: Partial<
      Record<"fullName" | "phoneNumber" | "email" | "form", string>
    > = {};

    if (flattened.fullName?.[0]) fieldErrors.fullName = flattened.fullName[0];
    if (flattened.phoneNumber?.[0])
      fieldErrors.phoneNumber = flattened.phoneNumber[0];
    if (flattened.email?.[0]) fieldErrors.email = flattened.email[0];
    if (flattened.website?.[0] || Object.keys(fieldErrors).length === 0) {
      fieldErrors.form = "Please review your registration details and try again.";
    }

    return { success: false, fieldErrors };
  }

  const normalizedPhone = normalizeKenyanPhone(parsed.data.phoneNumber);
  if (!normalizedPhone) {
    return {
      success: false,
      fieldErrors: {
        phoneNumber:
          "Enter a valid Kenyan phone number (e.g. 0712 345 678, 0112 345 678, or +254712345678).",
      },
    };
  }

  const trimmedEmail = parsed.data.email.trim();
  const normalizedEmail = normalizeEmail(trimmedEmail);

  return {
    success: true,
    data: {
      fullName: parsed.data.fullName,
      phoneNumber: parsed.data.phoneNumber.trim(),
      normalizedPhone,
      email: trimmedEmail,
      normalizedEmail,
      newsletterConsent: parsed.data.newsletterConsent,
      photoConsent: parsed.data.photoConsent,
    },
  };
}
