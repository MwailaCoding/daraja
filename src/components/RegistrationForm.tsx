"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { eventConfig } from "@/config/event";
import { validateAndNormalizeRegistration } from "@/lib/validation";
import {
  CompletedRegistration,
  SuccessConfirmation,
} from "./SuccessConfirmation";

interface FormValues {
  fullName: string;
  phoneNumber: string;
  email: string;
  newsletterConsent: boolean;
  photoConsent: boolean;
  website: string; // invisible honeypot
}

type FieldErrorMap = Partial<
  Record<"fullName" | "phoneNumber" | "email" | "form", string>
>;

const INITIAL_VALUES: FormValues = {
  fullName: "",
  phoneNumber: "",
  email: "",
  newsletterConsent: false,
  photoConsent: false,
  website: "",
};

interface RegistrationFormProps {
  onOpenPrivacy: () => void;
}

export function RegistrationForm({ onOpenPrivacy }: RegistrationFormProps) {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completed, setCompleted] = useState<CompletedRegistration | null>(
    null
  );

  // Ref guard prevents rapid double-taps before React state re-renders
  const submittingRef = useRef(false);

  const handleFieldChange = (
    field: "fullName" | "phoneNumber" | "email",
    nextValue: string
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    setSubmitError(null);

    // Client-side validation & normalization check before network request
    const validation = validateAndNormalizeRegistration(values);
    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      if (validation.fieldErrors.form) {
        setSubmitError(validation.fieldErrors.form);
      }
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          fullName: validation.data.fullName,
          phoneNumber: validation.data.normalizedPhone,
          email: validation.data.normalizedEmail,
          newsletterConsent: validation.data.newsletterConsent,
          photoConsent: validation.data.photoConsent,
          website: values.website,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.status === 201 && data?.registration) {
        setCompleted({
          fullName: data.registration.fullName,
          newsletterConsent: Boolean(data.registration.newsletterConsent),
          photoConsent: Boolean(data.registration.photoConsent),
          registeredAt:
            data.registration.registeredAt ?? new Date().toISOString(),
        });
        setValues(INITIAL_VALUES);
        setFieldErrors({});
        setSubmitError(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (response.status === 400 && data?.fieldErrors) {
        setFieldErrors(data.fieldErrors as FieldErrorMap);
        setSubmitError(
          typeof data.error === "string"
            ? data.error
            : "Please check the highlighted fields and try again."
        );
        return;
      }

      if (response.status === 409) {
        setSubmitError(
          typeof data?.error === "string"
            ? data.error
            : "This email address or phone number has already been used to register."
        );
        return;
      }

      if (response.status === 429) {
        setSubmitError(
          typeof data?.error === "string"
            ? data.error
            : "Too many registration attempts. Please wait a moment and try again."
        );
        return;
      }

      setSubmitError(
        typeof data?.error === "string"
          ? data.error
          : "We could not complete your registration right now. Please try again."
      );
    } catch {
      setSubmitError(
        "Unable to reach the registration server. Please check your internet connection and try again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (completed) {
    return (
      <SuccessConfirmation
        registration={completed}
        onStartNewRegistration={() => {
          setCompleted(null);
          setValues(INITIAL_VALUES);
          setFieldErrors({});
          setSubmitError(null);
        }}
      />
    );
  }

  return (
    <section
      aria-labelledby="registration-form-heading"
      className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_14px_38px_-16px_rgba(30,36,33,0.12)]"
    >
      <div
        className="h-1.5 w-full"
        style={{
          background:
            "linear-gradient(90deg, var(--brand-primary) 0%, var(--brand-secondary) 100%)",
        }}
      />

      <div className="px-5 py-6 sm:px-8 sm:py-8">
        <div className="mb-6">
          <h2
            id="registration-form-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[var(--brand-text-primary)] sm:text-[1.75rem]"
          >
            {eventConfig.formHeading}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--brand-text-secondary)]">
            {eventConfig.formInstruction}
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3.5 text-sm text-red-900"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Honeypot field — hidden from human attendees and assistive tech */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
          >
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={values.website}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, website: e.target.value }))
              }
            />
          </div>

          {/* FIELD 1: FULL NAME */}
          <div>
            <label
              htmlFor="fullName"
              className="mb-1.5 block text-sm font-semibold text-[var(--brand-text-primary)]"
            >
              Full Name{" "}
              <span className="text-red-700" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand-text-secondary)]"
                aria-hidden="true"
              />
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                maxLength={120}
                placeholder="e.g. Amina Wanjiku"
                disabled={isSubmitting}
                value={values.fullName}
                onChange={(e) => handleFieldChange("fullName", e.target.value)}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName ? "fullName-error" : undefined
                }
                className={`min-h-[48px] w-full rounded-xl border bg-white py-3 pl-10 pr-4 text-base text-[var(--brand-text-primary)] placeholder:text-[var(--brand-text-secondary)]/60 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/30 disabled:cursor-not-allowed disabled:opacity-60 ${
                  fieldErrors.fullName
                    ? "border-red-500 focus:border-red-600"
                    : "border-[var(--brand-border)] focus:border-[var(--brand-primary)]"
                }`}
              />
            </div>
            {fieldErrors.fullName && (
              <p
                id="fullName-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-700"
              >
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          {/* FIELD 2: PHONE NUMBER */}
          <div>
            <label
              htmlFor="phoneNumber"
              className="mb-1.5 block text-sm font-semibold text-[var(--brand-text-primary)]"
            >
              Phone Number{" "}
              <span className="text-red-700" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand-text-secondary)]"
                aria-hidden="true"
              />
              <input
                id="phoneNumber"
                name="phoneNumber"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                maxLength={32}
                placeholder="e.g. 0712 345 678 or +254712345678"
                disabled={isSubmitting}
                value={values.phoneNumber}
                onChange={(e) =>
                  handleFieldChange("phoneNumber", e.target.value)
                }
                aria-invalid={Boolean(fieldErrors.phoneNumber)}
                aria-describedby={
                  fieldErrors.phoneNumber
                    ? "phoneNumber-error phoneNumber-hint"
                    : "phoneNumber-hint"
                }
                className={`min-h-[48px] w-full rounded-xl border bg-white py-3 pl-10 pr-4 text-base text-[var(--brand-text-primary)] placeholder:text-[var(--brand-text-secondary)]/60 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/30 disabled:cursor-not-allowed disabled:opacity-60 ${
                  fieldErrors.phoneNumber
                    ? "border-red-500 focus:border-red-600"
                    : "border-[var(--brand-border)] focus:border-[var(--brand-primary)]"
                }`}
              />
            </div>
            <p
              id="phoneNumber-hint"
              className="mt-1.5 text-xs text-[var(--brand-text-secondary)]"
            >
              Kenyan mobile formats supported: 07XX, 01XX, +2547XX, or +2541XX.
            </p>
            {fieldErrors.phoneNumber && (
              <p
                id="phoneNumber-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-700"
              >
                {fieldErrors.phoneNumber}
              </p>
            )}
          </div>

          {/* FIELD 3: EMAIL ADDRESS */}
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-semibold text-[var(--brand-text-primary)]"
            >
              Email Address{" "}
              <span className="text-red-700" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand-text-secondary)]"
                aria-hidden="true"
              />
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                required
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={254}
                placeholder="e.g. amina@example.com"
                disabled={isSubmitting}
                value={values.email}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "email-error" : undefined
                }
                className={`min-h-[48px] w-full rounded-xl border bg-white py-3 pl-10 pr-4 text-base text-[var(--brand-text-primary)] placeholder:text-[var(--brand-text-secondary)]/60 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/30 disabled:cursor-not-allowed disabled:opacity-60 ${
                  fieldErrors.email
                    ? "border-red-500 focus:border-red-600"
                    : "border-[var(--brand-border)] focus:border-[var(--brand-primary)]"
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p
                id="email-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-700"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          {/* C. CONSENT SECTION */}
          <fieldset
            disabled={isSubmitting}
            className="space-y-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-bg)] p-4 sm:p-5"
          >
            <legend className="sr-only">
              Communication &amp; Media Preferences (Optional)
            </legend>

            <p
              aria-hidden="true"
              className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]"
            >
              Communication &amp; Media Preferences (Optional)
            </p>

            <p className="text-xs leading-relaxed text-[var(--brand-text-secondary)]">
              Both selections below are optional and unchecked by default. You
              can complete your registration without selecting either option.
            </p>

            {/* FIELD 4: NEWSLETTER & MARKETING CONSENT */}
            <label
              htmlFor="newsletterConsent"
              className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg p-1.5 transition-colors hover:bg-black/[0.02]"
            >
              <input
                id="newsletterConsent"
                name="newsletterConsent"
                type="checkbox"
                checked={values.newsletterConsent}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    newsletterConsent: e.target.checked,
                  }))
                }
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-[var(--brand-border)] accent-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2"
              />
              <span className="text-sm leading-snug text-[var(--brand-text-primary)]">
                {eventConfig.consents.newsletterLabel}
              </span>
            </label>

            {/* FIELD 5: PHOTOGRAPHY & VIDEO CONSENT */}
            <label
              htmlFor="photoConsent"
              className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg p-1.5 transition-colors hover:bg-black/[0.02]"
            >
              <input
                id="photoConsent"
                name="photoConsent"
                type="checkbox"
                checked={values.photoConsent}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    photoConsent: e.target.checked,
                  }))
                }
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-[var(--brand-border)] accent-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2"
              />
              <span className="text-sm leading-snug text-[var(--brand-text-primary)]">
                {eventConfig.consents.photoLabel}
              </span>
            </label>
          </fieldset>

          {/* D. SUBMISSION SECTION */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[var(--brand-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-75"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-5 w-5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>{eventConfig.submittingLabel}</span>
                </>
              ) : (
                <span>{eventConfig.submitButtonLabel}</span>
              )}
            </button>

            <p className="mt-3.5 text-center text-xs leading-relaxed text-[var(--brand-text-secondary)]">
              <ShieldCheck
                className="-mt-0.5 mr-1 inline-block h-3.5 w-3.5 text-[var(--brand-primary)]"
                aria-hidden="true"
              />
              Your information is kept private.{" "}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="font-semibold text-[var(--brand-primary)] underline decoration-[var(--brand-primary)]/40 underline-offset-2 hover:decoration-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
              >
                Read Privacy Notice
              </button>
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
