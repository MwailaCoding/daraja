/**
 * Central Event Configuration
 * ---------------------------------------------------------------------------
 * Update this single file to customize all event details, branding colours,
 * copy, contact information, and privacy notice metadata across the entire
 * registration application.
 *
 * Fields marked with "[...]" are intentional placeholders waiting for official
 * event details to be supplied by the organizers.
 */

export interface EventPrivacySection {
  heading: string;
  body: string;
}

export interface EventConfig {
  organizationName: string;
  eventName: string;
  eventLogo: string;
  eventLogoAlt: string;
  eventTagline: string;
  eventDescription: string;
  eventDate: string | null;
  eventVenue: string | null;
  pageTitle: string;
  pageDescription: string;
  formHeading: string;
  formInstruction: string;
  submitButtonLabel: string;
  submittingLabel: string;
  successTitle: string;
  successMessage: string;
  colors: {
    primary: string;
    primaryHover: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    textPrimary: string;
    textSecondary: string;
    border: string;
  };
  consents: {
    newsletterLabel: string;
    photoLabel: string;
  };
  contact: {
    email: string | null;
    phone: string | null;
    website: string | null;
  };
  privacy: {
    shortNotice: string;
    modalTitle: string;
    lastUpdated: string;
    dataControllerPlaceholder: string;
    sections: EventPrivacySection[];
    disclaimer: string;
  };
}

export const eventConfig: EventConfig = {
  organizationName: "Daraja Africa",
  eventName: "[Event Name Placeholder]",
  eventLogo: "/images/daraja-logo.png",
  eventLogoAlt: "Daraja Africa Emblem",
  eventTagline: "[Event Tagline Placeholder]",
  eventDescription:
    "[Short event description placeholder — update this in src/config/event.ts before launch.]",
  eventDate: "[Event Date Placeholder]",
  eventVenue: "[Event Venue Placeholder]",

  pageTitle: "Event Registration | Daraja Africa",
  pageDescription:
    "Quick arrival registration for Daraja Africa event attendees.",

  formHeading: "Register for the Event",
  formInstruction:
    "Welcome! Please fill in your details below to check in. Fields marked with * are required.",
  submitButtonLabel: "Complete Registration",
  submittingLabel: "Completing Registration...",

  successTitle: "You're successfully registered!",
  successMessage:
    "Thank you for registering. We look forward to having you at the event.",

  // Palette derived from the Daraja Africa emblem (Forest Sage, Terracotta, Warm Cream)
  colors: {
    primary: "#2F5241",
    primaryHover: "#233F32",
    secondary: "#8C6239",
    accent: "#E2B4AE",
    background: "#FAF6F0",
    surface: "#FFFFFF",
    textPrimary: "#1E2421",
    textSecondary: "#525D56",
    border: "#DDD5C8",
  },

  consents: {
    newsletterLabel:
      "I would like to receive newsletters, marketing communications and updates about future events.",
    photoLabel:
      "I consent to being photographed or recorded during this event and having the resulting content used for event-related media and promotional purposes.",
  },

  contact: {
    email: "[events-contact@example.com]",
    phone: null,
    website: null,
  },

  privacy: {
    shortNotice:
      "Your details are collected solely for event registration and the optional preferences you select.",
    modalTitle: "Privacy & Data Protection Notice",
    lastUpdated: "[Update Date Placeholder]",
    dataControllerPlaceholder:
      "[Insert Official Organizer Legal Name & Contact Email in src/config/event.ts]",
    sections: [
      {
        heading: "1. Information We Collect",
        body: "We collect only the personal details you provide on this form: your full name, phone number, email address, and your optional communication and media consent choices.",
      },
      {
        heading: "2. Why We Collect Your Details",
        body: "Your contact details are used to record your attendance at this event and manage event logistics. Marketing communications and event photography/video use occur strictly if you explicitly opt in using the separate checkboxes on this form.",
      },
      {
        heading: "3. Independent & Optional Consent",
        body: "Both newsletter/marketing consent and photography/video consent are completely optional and unchecked by default. You may register and attend the event without granting either consent. When granted, we record the date and time of your consent.",
      },
      {
        heading: "4. Security & Storage",
        body: "Registration records are transmitted over HTTPS and stored in a secured PostgreSQL database accessible only to authorized event organizers. No public attendee directory or lookup endpoint exists.",
      },
      {
        heading: "5. Your Rights (Kenya Data Protection Act, 2019)",
        body: "Under principles aligned with the Kenya Data Protection Act, 2019, you have the right to be informed about how your data is used, to request access to or correction of your personal data, to request deletion where applicable, and to withdraw your marketing or media consent at any time by contacting the event organizer.",
      },
      {
        heading: "6. Data Controller & Contact",
        body: "Data Controller: [Insert Official Organizer Legal Name]. To request access, updates, deletion, or withdrawal of consent, please contact: [events-contact@example.com].",
      },
    ],
    disclaimer:
      "Note for Organizers: Review and finalize this notice with your organization's legal or data protection advisor before publishing the event.",
  },
};
