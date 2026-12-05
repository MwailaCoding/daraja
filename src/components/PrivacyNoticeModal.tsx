"use client";

import { useEffect, useRef } from "react";
import { ShieldCheck, X } from "lucide-react";
import { eventConfig } from "@/config/event";

interface PrivacyNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrivacyNoticeModal({
  isOpen,
  onClose,
}: PrivacyNoticeModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-modal-title"
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--brand-border)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--brand-primary) 10%, transparent)",
                color: "var(--brand-primary)",
              }}
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="privacy-modal-title"
                className="font-display text-xl font-semibold leading-tight text-[var(--brand-text-primary)]"
              >
                {eventConfig.privacy.modalTitle}
              </h2>
              <p className="text-xs text-[var(--brand-text-secondary)]">
                Last updated: {eventConfig.privacy.lastUpdated}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close privacy notice"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--brand-text-secondary)] transition-colors hover:bg-black/5 hover:text-[var(--brand-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-[var(--brand-text-secondary)] sm:px-6">
          {eventConfig.privacy.sections.map((section) => (
            <section key={section.heading} className="space-y-1">
              <h3 className="font-semibold text-[var(--brand-text-primary)]">
                {section.heading}
              </h3>
              <p>{section.body}</p>
            </section>
          ))}

          <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-bg)] p-3.5 text-xs text-[var(--brand-text-secondary)]">
            {eventConfig.privacy.disclaimer}
          </div>
        </div>

        <div className="border-t border-[var(--brand-border)] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2"
          >
            Close Notice
          </button>
        </div>
      </div>
    </div>
  );
}
