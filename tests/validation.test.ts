import { describe, expect, it } from "vitest";
import {
  normalizeEmail,
  normalizeFullName,
  normalizeKenyanPhone,
  validateAndNormalizeRegistration,
} from "@/lib/validation";

describe("Full name validation & normalization", () => {
  it("trims surrounding spaces and collapses internal whitespace", () => {
    expect(normalizeFullName("   Amina   Wanjiku   ")).toBe("Amina Wanjiku");
  });

  it("accepts names with spaces, hyphens, apostrophes, and accented letters", () => {
    const res = validateAndNormalizeRegistration({
      fullName: "  Dr. Jean-Luc O'Brien Mwangi  ",
      phoneNumber: "0712345678",
      email: "jean@example.com",
      newsletterConsent: false,
      photoConsent: false,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.fullName).toBe("Dr. Jean-Luc O'Brien Mwangi");
    }
  });

  it("rejects empty or whitespace-only names", () => {
    const res = validateAndNormalizeRegistration({
      fullName: "    ",
      phoneNumber: "0712345678",
      email: "test@example.com",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.fieldErrors.fullName).toBeDefined();
    }
  });

  it("rejects invalid characters in full name", () => {
    const res = validateAndNormalizeRegistration({
      fullName: "<script>alert(1)</script>",
      phoneNumber: "0712345678",
      email: "test@example.com",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.fieldErrors.fullName).toBeDefined();
    }
  });
});

describe("Kenyan phone number validation & normalization", () => {
  it("normalizes all valid Kenyan mobile formats to +254XXXXXXXXX", () => {
    expect(normalizeKenyanPhone("+254712345678")).toBe("+254712345678");
    expect(normalizeKenyanPhone("+254112345678")).toBe("+254112345678");
    expect(normalizeKenyanPhone("0712345678")).toBe("+254712345678");
    expect(normalizeKenyanPhone("0112345678")).toBe("+254112345678");
    expect(normalizeKenyanPhone("254712345678")).toBe("+254712345678");
    expect(normalizeKenyanPhone("254112345678")).toBe("+254112345678");
  });

  it("strips spaces, hyphens, and parentheses before normalizing", () => {
    expect(normalizeKenyanPhone("0712 345 678")).toBe("+254712345678");
    expect(normalizeKenyanPhone("+254 712-345-678")).toBe("+254712345678");
    expect(normalizeKenyanPhone("(0112) 345-678")).toBe("+254112345678");
  });

  it("rejects invalid prefixes, wrong lengths, and non-numeric strings", () => {
    expect(normalizeKenyanPhone("071234567")).toBeNull(); // too short
    expect(normalizeKenyanPhone("07123456789")).toBeNull(); // too long
    expect(normalizeKenyanPhone("0212345678")).toBeNull(); // unsupported prefix
    expect(normalizeKenyanPhone("+254812345678")).toBeNull(); // unsupported prefix
    expect(normalizeKenyanPhone("+14155552671")).toBeNull(); // non-Kenyan
    expect(normalizeKenyanPhone("not-a-phone")).toBeNull();
    expect(normalizeKenyanPhone("")).toBeNull();
  });
});

describe("Email validation & normalization", () => {
  it("trims and lowercases valid emails", () => {
    expect(normalizeEmail("  Amina.Wanjiku@Example.COM  ")).toBe(
      "amina.wanjiku@example.com"
    );
  });

  it("rejects malformed email addresses", () => {
    const res = validateAndNormalizeRegistration({
      fullName: "Amina Wanjiku",
      phoneNumber: "0712345678",
      email: "invalid-email@",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.fieldErrors.email).toBeDefined();
    }
  });
});

describe("Consents & honeypot", () => {
  it("defaults both consent preferences independently to false", () => {
    const res = validateAndNormalizeRegistration({
      fullName: "Amina Wanjiku",
      phoneNumber: "0712345678",
      email: "amina@example.com",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.newsletterConsent).toBe(false);
      expect(res.data.photoConsent).toBe(false);
    }
  });

  it("rejects submissions where the hidden honeypot is populated", () => {
    const res = validateAndNormalizeRegistration({
      fullName: "Bot User",
      phoneNumber: "0712345678",
      email: "bot@example.com",
      website: "https://spam.example.com",
    });
    expect(res.success).toBe(false);
  });
});
