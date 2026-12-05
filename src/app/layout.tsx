import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { eventConfig } from "@/config/event";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: eventConfig.pageTitle,
  description: eventConfig.pageDescription,
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: eventConfig.colors.primary,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const themeStyle = {
    "--brand-primary": eventConfig.colors.primary,
    "--brand-primary-hover": eventConfig.colors.primaryHover,
    "--brand-secondary": eventConfig.colors.secondary,
    "--brand-accent": eventConfig.colors.accent,
    "--brand-bg": eventConfig.colors.background,
    "--brand-surface": eventConfig.colors.surface,
    "--brand-text-primary": eventConfig.colors.textPrimary,
    "--brand-text-secondary": eventConfig.colors.textSecondary,
    "--brand-border": eventConfig.colors.border,
  } as React.CSSProperties;

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${plusJakarta.variable}`}
      style={themeStyle}
    >
      <body className="event-backdrop antialiased selection:bg-[var(--brand-primary)] selection:text-white">
        {children}
      </body>
    </html>
  );
}
