# Daraja Africa — Event Registration System

A lightweight, mobile-first, single-event registration web application built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Zod**, **Prisma ORM**, and hosted **PrimeCloud PostgreSQL**.

Attendees scan a single QR code displayed at the event entrance to open the registration page, submit their contact details and optional consent preferences, and receive immediate confirmation.

---

## Key Features & Scope

- **Single-Event Focus**: One public registration page (`/`), one registration form, no logins, no attendee accounts, no admin dashboard, no payments.
- **Centralized Branding**: All event details, colours, placeholders, contact details, and privacy copy live in [`src/config/event.ts`](./src/config/event.ts).
- **Kenyan Phone Normalization**: Accepts `+2547XXXXXXXX`, `+2541XXXXXXXX`, `07XXXXXXXX`, `01XXXXXXXX`, and `2547...`/`2541...` (tolerating spaces/hyphens) and normalizes strictly to `+254XXXXXXXXX`.
- **Duplicate Protection**: Normalizes both email (lowercase) and phone number (`+254...`), checks duplicates prior to insertion, and enforces PostgreSQL `UNIQUE` constraints against concurrent submissions.
- **Independent Optional Consents**: Newsletter/marketing and photography/video checkboxes are separate, optional, and unchecked by default. Consent timestamps are recorded server-side only when consent is granted and enforced with database `CHECK` constraints.
- **Security & Privacy**:
  - Server-only database access (`DATABASE_URL` never exposed to the browser).
  - No public attendee listing or lookup API (`POST /api/register` only).
  - PostgreSQL-backed rate limiting using SHA-256 hashed IPs (works on Vercel serverless without Redis; venue-Wi-Fi-friendly defaults).
  - Accessible Privacy Notice modal aligned with Kenya Data Protection Act (2019) transparency principles.

---

## 1. Customizing Event Details

Edit [`src/config/event.ts`](./src/config/event.ts) before going live to replace all `[...]` placeholders with official event details:

- `eventName`, `eventTagline`, `eventDescription`
- `eventDate`, `eventVenue`
- `colors` (currently derived from the Daraja Africa logo)
- `contact.email` and `privacy` data controller details

---

## 2. Environment Setup

Copy `.env.example` to `.env` (never commit `.env`):

```bash
cp .env.example .env
```

Set your rotated PrimeCloud PostgreSQL connection string and a random rate-limit salt in `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"
RATE_LIMIT_MAX_REQUESTS="30"
RATE_LIMIT_WINDOW_MINUTES="10"
RATE_LIMIT_SALT="generate-a-long-random-string"
```

---

## 3. Database Connectivity, Migrations & Prisma Client

1. Install dependencies:
   ```bash
   npm install
   ```

2. Verify PostgreSQL connectivity, SSL mode, and existing tables:
   ```bash
   npm run db:check
   ```

3. Apply Prisma migrations safely (additive only — does not touch unrelated tables):
   ```bash
   npm run db:migrate
   ```

4. Generate Prisma Client:
   ```bash
   npm run db:generate
   ```

---

## 4. Running Locally

```bash
npm run dev
```

Open `http://localhost:3000`.

---

## 5. Running Tests

- Unit & UI component tests:
  ```bash
  npm run test
  ```
- Live PostgreSQL, API & security integration tests (automatically cleans up synthetic test rows):
  ```bash
  npm run test:db
  ```
- Full test suite + production build check:
  ```bash
  npm run test:all
  npm run build
  ```

---

## 6. Deploying to Vercel

1. Push this repository to GitHub (confirm `.env` is excluded via `.gitignore`).
2. Import the repository into [Vercel](https://vercel.com).
3. In **Project Settings → Environment Variables**, add:
   - `DATABASE_URL` (your rotated PrimeCloud PostgreSQL URL with verified SSL parameter)
   - `RATE_LIMIT_SALT` (a unique random string)
   - Optional: `RATE_LIMIT_MAX_REQUESTS` (`30`) and `RATE_LIMIT_WINDOW_MINUTES` (`10`)
4. Deploy. Vercel runs `npm run build` (`prisma generate && next build`) and provisions automatic HTTPS.
5. Verify the deployed public URL on a mobile phone by completing a test registration (or verifying form loading and validation).

---

## 7. Generating the Final Production QR Code

Once deployed to your **final HTTPS production URL**, generate high-resolution print-ready PNG (`2048×2048`, high error correction `H`) and scalable SVG QR codes:

```bash
npm run generate-qr -- https://your-production-domain.com
```

Assets are saved to:
- `qr-assets/event-registration-qr.png`
- `qr-assets/event-registration-qr.svg`

> The script refuses `localhost`, private IPs, and non-HTTPS URLs to prevent accidentally printing a non-production QR code. Always test the final PNG/SVG by scanning it with a mobile phone before printing entrance signage.
