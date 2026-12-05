"use client";

import {
  Calendar,
  Camera,
  CheckCircle2,
  Mail,
  MapPin,
  UserPlus,
} from "lucide-react";
import { eventConfig } from "@/config/event";

export interface CompletedRegistration {
  fullName: string;
  newsletterConsent: boolean;
  photoConsent: boolean;
  registeredAt: string;
}

interface SuccessConfirmationProps {
  registration: CompletedRegistration;
  onStartNewRegistration: () => void;
}

export function SuccessConfirmation({
  registration,
  onStartNewRegistration,
}: SuccessConfirmationProps) {
  return (
    <section
      aria-live="polite"
      className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_14px_38px_-16px_rgba(30,36,33,0.12)]"
    >
      <div
        className="h-1.5 w-full"
        style={{
          background:
            "linear-gradient(90deg, var(--brand-primary) 0%, var(--brand-secondary) 100%)",
        }}
      />

      <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
        <div
          className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--brand-primary) 12%, transparent)",
            color: "var(--brand-primary)",
          }}
        >
          <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
        </div>

        <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--brand-text-primary)] sm:text-[2rem]">
          {eventConfig.successTitle}
        </h2>

        <p className="mx-auto mt-2.5 max-w-md text-base leading-relaxed text-[var(--brand-text-secondary)]">
          {eventConfig.successMessage}
        </p>

        <div className="mt-7 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-bg)] p-4 text-left sm:p-5">
          <div className="flex flex-col gap-1 border-b border-[var(--brand-border)] pb-3.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
              Registered Attendee
            </span>
            <span className="text-lg font-semibold text-[var(--brand-text-primary)]">
              {registration.fullName}
            </span>
          </div>

          {(eventConfig.eventDate || eventConfig.eventVenue) && (
            <div className="mt-3.5 space-y-2 border-b border-[var(--brand-border)] pb-3.5 text-sm text-[var(--brand-text-secondary)]">
              {eventConfig.eventDate && (
                <div className="flex items-start gap-2.5">
                  <Calendar
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-secondary)]"
                    aria-hidden="true"
                  />
                  <span>{eventConfig.eventDate}</span>
                </div>
              )}
              {eventConfig.eventVenue && (
                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-secondary)]"
                    aria-hidden="true"
                  />
                  <span>{eventConfig.eventVenue}</span>
                </div>
              )}
            </div>
          )}

          <div className="mt-3.5 space-y-2 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-text-secondary)]">
              Your Preferences
            </p>
            <div className="flex items-center justify-between gap-2 text-[var(--brand-text-primary)]">
              <span className="flex items-center gap-2">
                <Mail
                  className="h-4 w-4 shrink-0 text-[var(--brand-secondary)]"
                  aria-hidden="true"
                />
                <span>Newsletter &amp; event updates</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  registration.newsletterConsent
                    ? "bg-[#2F5241]/12 text-[#2F5241]"
                    : "bg-black/5 text-[var(--brand-text-secondary)]"
                }`}
              >
                {registration.newsletterConsent ? "Opted in" : "Not selected"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-[var(--brand-text-primary)]">
              <span className="flex items-center gap-2">
                <Camera
                  className="h-4 w-4 shrink-0 text-[var(--brand-secondary)]"
                  aria-hidden="true"
                />
                <span>Event photography &amp; video</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  registration.photoConsent
                    ? "bg-[#2F5241]/12 text-[#2F5241]"
                    : "bg-black/5 text-[var(--brand-text-secondary)]"
                }`}
              >
                {registration.photoConsent ? "Consented" : "Not selected"}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <button
            type="button"
            onClick={onStartNewRegistration}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--brand-border)] bg-transparent px-4 py-2.5 text-sm font-medium text-[var(--brand-text-secondary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Register another attendee</span>
          </button>
        </div>
      </div>
    </section>
  );
}
