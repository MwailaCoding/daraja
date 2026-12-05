"use client";

import { useState } from "react";
import Image from "next/image";
import { Calendar, Mail, MapPin } from "lucide-react";
import { eventConfig } from "@/config/event";
import { RegistrationForm } from "@/components/RegistrationForm";
import { PrivacyNoticeModal } from "@/components/PrivacyNoticeModal";

export function EventRegistrationPage() {
  const [privacyOpen, setPrivacyOpen] = useState(false);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-10 pt-7 sm:px-6 sm:pt-11">
        {/* A. EVENT HEADER */}
        <header className="mb-7 text-center sm:mb-8">
          <div className="mx-auto mb-4 flex justify-center">
            <Image
              src={eventConfig.eventLogo}
              alt={eventConfig.eventLogoAlt}
              width={144}
              height={144}
              priority
              className="h-auto w-32 object-contain drop-shadow-[0_6px_16px_rgba(30,36,33,0.08)] sm:w-36"
            />
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-secondary)]">
            {eventConfig.organizationName}
          </p>

          <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-tight text-[var(--brand-text-primary)] sm:text-4xl">
            {eventConfig.eventName}
          </h1>

          {eventConfig.eventTagline && (
            <p className="mt-1.5 text-sm font-medium text-[var(--brand-primary)] sm:text-base">
              {eventConfig.eventTagline}
            </p>
          )}

          {eventConfig.eventDescription && (
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--brand-text-secondary)]">
              {eventConfig.eventDescription}
            </p>
          )}

          {(eventConfig.eventDate || eventConfig.eventVenue) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-[var(--brand-text-primary)]">
              {eventConfig.eventDate && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)]/90 px-3 py-1.5">
                  <Calendar
                    className="h-3.5 w-3.5 text-[var(--brand-secondary)]"
                    aria-hidden="true"
                  />
                  <span>{eventConfig.eventDate}</span>
                </span>
              )}
              {eventConfig.eventVenue && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)]/90 px-3 py-1.5">
                  <MapPin
                    className="h-3.5 w-3.5 text-[var(--brand-secondary)]"
                    aria-hidden="true"
                  />
                  <span>{eventConfig.eventVenue}</span>
                </span>
              )}
            </div>
          )}
        </header>

        {/* B, C, D. REGISTRATION FORM OR SUCCESS SCREEN */}
        <RegistrationForm onOpenPrivacy={() => setPrivacyOpen(true)} />
      </main>

      {/* E. FOOTER */}
      <footer className="border-t border-[var(--brand-border)]/80 bg-[var(--brand-surface)]/60 px-4 py-6 text-center text-xs text-[var(--brand-text-secondary)]">
        <div className="mx-auto max-w-lg space-y-2">
          <p className="font-semibold text-[var(--brand-text-primary)]">
            {eventConfig.organizationName} &middot; {eventConfig.eventName}
          </p>

          <p className="leading-relaxed">{eventConfig.privacy.shortNotice}</p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1">
            {eventConfig.contact.email && (
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5 text-[var(--brand-secondary)]" aria-hidden="true" />
                <span>{eventConfig.contact.email}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="font-semibold text-[var(--brand-primary)] underline decoration-[var(--brand-primary)]/40 underline-offset-2 hover:decoration-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
            >
              Privacy Notice
            </button>
          </div>
        </div>
      </footer>

      <PrivacyNoticeModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
      />
    </div>
  );
}
