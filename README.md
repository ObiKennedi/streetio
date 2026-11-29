# Street IO

Pay-per-article scam-prevention publication. Users fund a wallet by bank transfer, upload the receipt, an admin confirms it, and users buy articles that stay in their library.

**Stack:** Next.js 16 (App Router) · TypeScript · Prisma 7 + PostgreSQL · Better Auth (email/password + Google) · Cloudinary · Resend · Telegram alerts · SCSS (BEM)

## What's in this folder

This ZIP holds the app source only. Merge it into your existing Next.js project (it keeps your `@/` path alias and `component/` folder). It does not include `package.json`, `tsconfig.json` or `next.config` — keep yours.

```
app/
  (root)/        landing page, articles/[slug], contact, anti-scam-policy, terms, privacy
  (auth)/        sign-in, sign-up, forgot/reset password, accept-policy, suspended
  dashboard/     wallet, deposit, transactions, library, new, categories, profile
  admin/         overview, deposits, articles, categories, users, transactions, inbox, settings
  api/auth/      Better Auth handler
component/       UI components + SCSS (shared.scss is used everywhere)
lib/             auth, session guards, wallet money operations, Cloudinary, Telegram, email, queries
prisma/          schema.prisma, wallet-checks.sql
scripts/         make-admin.ts
public/          streetio-logo.png, streetio-logo-reversed.png
```

## Install

```bash
npm i better-auth @prisma/client @prisma/adapter-pg pg resend react-markdown remark-gfm lucide-react server-only
npm i -D prisma tsx dotenv sass
```

## Set up

1. Copy `.env.example` to `.env` and fill it in.
2. Point Prisma's generated client at your alias: the schema outputs to `generated/prisma`, imported as `@/generated/prisma/client`.
3. Create the database:
   ```bash
   npx prisma migrate dev --create-only --name init
   # paste prisma/wallet-checks.sql at the bottom of the new migration.sql
   npx prisma migrate dev
   ```
4. Run the app, sign up with your own account, then make yourself admin:
   ```bash
   npx tsx scripts/make-admin.ts you@example.com
   ```
5. In **Admin → Settings**: add the bank account users should pay into and send a Telegram test message.
6. In **Admin → Categories** and **Admin → Articles**: add your first content.

## Services

| Service | Used for | Setup |
| --- | --- | --- |
| Google Cloud | Google sign-in | OAuth client (Web). Redirect URI: `<APP_URL>/api/auth/callback/google` |
| Resend | Verification, password reset, deposit emails | Verify your sending domain, set `EMAIL_FROM` |
| Cloudinary | Article covers (public) and deposit receipts (private) | Turn on **Settings → Security → Allow delivery of PDF and ZIP files** so PDF receipts open |
| Telegram | New-deposit alerts to admins | Steps are on the Admin → Settings page |

## Before launch

- Review the Anti-Scam Policy and Terms text (drafts) and update the Privacy Policy for manual deposits (receipts, sender names, Telegram alerts).
- Account deletion is recorded but not yet purged automatically after 30 days — add a scheduled job.
- Set `APP_URL` to your https domain (Telegram buttons don't accept localhost links).
