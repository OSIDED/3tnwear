# 3TN

Luxury clothing storefront for Ghana: public brand site, Paystack checkout (card and Mobile Money, GHS) and an admin panel that edits everything without code.

Stack: React 18 + Vite, React Router, Tailwind (CSS-variable theme), Supabase (Postgres, Auth, Storage, RLS, Edge Functions), Paystack, Zustand, TanStack Query, GSAP, Framer Motion, React Hook Form + Zod, DOMPurify, Resend.

## What is where

```
src/
  components/ (ui, layout, shop, animation, sections, admin)
  pages/            public pages        pages/admin/   16 admin pages
  hooks/  lib/  store/  styles/
supabase/
  migrations/       0001 schema, 0002 RLS, 0003 storage, 0004 seed, 0005 functions + extra content
  functions/        create-checkout, paystack-webhook, verify-payment, track-order,
                    public-forms, send-email, admin-actions, _shared/
vercel.json         CSP + security headers + SPA rewrite
```

## Setup, step by step

### 1. Install and configure
```bash
npm install
cp .env.example .env     # fill in the values below
```
`.env` (browser-safe values only): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PAYSTACK_PUBLIC_KEY`, `VITE_SITE_URL`, `VITE_TURNSTILE_SITE_KEY` (optional), `VITE_ADMIN_PATH` (default `/admin`).

### 2. Create the Supabase project and run the migrations
Open the SQL editor and run, in order: `0001_schema.sql`, `0002_rls.sql`, `0003_storage.sql`, `0004_seed.sql`, `0005_functions_and_content.sql`.
(Or `supabase link` then `supabase db push`.)

`0005` schedules `cancel_unpaid_orders()` every 30 minutes with `pg_cron`. If the extension is not enabled, turn it on under Database > Extensions and re-run that block. Stock is only deducted on successful payment, so cancelling an unpaid order has nothing to release.

### 3. Supabase Auth settings (Dashboard > Authentication)
- Sign In / Providers > Email: turn on **Confirm email** and set **minimum password length to 10 or more** with required character types.
- Multi-Factor: make sure **TOTP** is enabled. The admin login forces TOTP enrolment and verification (session level `aal2`) and the database functions re-check it.
- Attack Protection: enable **CAPTCHA (Turnstile)** and add your Turnstile secret. Disable public sign-ups only if you do not want customer accounts (customers use the same sign-up).
- URL configuration: set the Site URL to your production domain.

### 4. Deploy the Edge Functions and set secrets
```bash
supabase functions deploy create-checkout verify-payment paystack-webhook track-order public-forms send-email admin-actions
supabase secrets set \
  PAYSTACK_SECRET_KEY=sk_test_xxx \
  RESEND_API_KEY=re_xxx \
  OWNER_EMAIL=owner@example.com \
  SITE_URL=https://your-domain.com \
  TURNSTILE_SECRET_KEY=xxx \
  FROM_EMAIL="3TN <orders@your-domain.com>"
```
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected by Supabase. `supabase/config.toml` turns JWT checking off only for `paystack-webhook` (it is protected by the HMAC signature instead). CORS is limited to `SITE_URL` (use `ALLOWED_ORIGINS` for several domains). Verify your sending domain in Resend before using a custom `FROM_EMAIL`.

### 5. Paystack
1. Dashboard > Settings > API Keys & Webhooks: set the **Webhook URL** to `https://<project-ref>.supabase.co/functions/v1/paystack-webhook`.
2. Start with test keys. Swap to live keys (frontend public key and the `PAYSTACK_SECRET_KEY` secret) when ready. Enable Mobile Money for Ghana on your Paystack account.

### 5b. Realtime
`0005` adds the content tables to `supabase_realtime`, so admin edits reach open visitor tabs immediately.

### 6. Create the first owner
Create a user in Authentication > Users (or sign up on the site), confirm the email, then run in the SQL editor:
```sql
update public.profiles set role = 'owner'
where id = (select id from auth.users order by created_at asc limit 1);
```
Sign in at `/admin/login`, scan the QR code with an authenticator app, and enter the code. Invite staff later from Team and Roles.

### 7. Deploy the site
Vercel: import the repo, framework Vite, add the `VITE_*` variables, deploy. `vercel.json` already sets the CSP, HSTS, X-Frame-Options, Referrer-Policy and Permissions-Policy. For Netlify, copy those headers into `netlify.toml` and add a `/* /index.html 200` redirect.
Before launch: replace `YOUR-DOMAIN.com` in `public/sitemap.xml` and `public/robots.txt`. If you change `VITE_ADMIN_PATH`, update the `Disallow` line in `robots.txt` too.

## First things to do in the admin
Settings (owner email, maintenance mode) > Website Editor (site details, logo, theme, sections) > Products (replace the 8 sample products and their gradient placeholder photos) > Animation (upload photos) > Delivery (regions and fees) > Discounts.

## Security model in one paragraph
Every table has RLS. The browser can read published content and manage its own profile, addresses, wishlist and orders; it can never insert orders or touch payment fields. Prices, stock, discounts and delivery fees are recalculated in `create-checkout` from the database. The webhook verifies the HMAC-SHA512 signature, checks amount and currency against the stored total, and finalises in one SQL transaction (`process_paid_order`) that stores the event ID, so replays do nothing. Admin routes are guarded in the client and again by `is_admin()` / `is_staff()` policies, and admin functions require a TOTP-verified session. Secrets exist only as Edge Function secrets.

## Test checklist

Use Paystack **test mode** and test card/Mobile Money numbers from the Paystack docs.

| # | Test | How | Expected |
|---|------|-----|----------|
| 1 | Successful payment emails the owner | Add an item, check out with a test card, finish payment | Order shows `paid` in Admin > Orders, stock decreased, owner email and customer receipt arrive |
| 2 | Forged webhook rejected | `curl -X POST <webhook-url> -H "x-paystack-signature: bad" -d '{"event":"charge.success","data":{"reference":"x","amount":1,"currency":"GHS"}}'` | `401 Invalid signature`; no order changes |
| 3 | Valid signature, wrong amount | Replay a real event body re-signed with your secret but with a changed `amount` | Order stays `pending` (logged as mismatch) |
| 4 | Duplicate event idempotent | Resend the same successful event from the Paystack dashboard | Stock is decremented once; order unchanged |
| 5 | Price tampering | In dev tools edit `3tn-cart` in localStorage to set a price to 1 | Checkout total and Paystack amount still use the database price |
| 6 | Customer cannot read another's order | Signed in as customer A, run `supabase.from('orders').select()` in the console | Only A's orders returned; guest tracking needs number + email/phone |
| 7 | Non-admin cannot reach admin data | As a customer or logged out, query `audit_log`, `promo_codes`, `contact_messages`, `newsletter_subscribers` | Empty results or errors; `/admin` redirects to login |
| 8 | Role escalation blocked | As a customer: `update profiles set role='owner' where id = auth.uid()` | Error: only an owner can change roles |
| 9 | Admin requires 2FA | Sign in with password only and open `/admin` | Redirected to the code step; admin functions return 403 without `aal2` |
| 10 | Non-image uploads rejected | Upload a `.svg`, `.pdf` or a renamed `.exe` in Media Library / Animation Manager | Rejected in the browser; direct storage upload is also refused (bucket MIME list) |
| 11 | Animation loops and updates live | Open the site, upload 6+ images in Admin > Animation, save and publish | Scatter, strip and ring loop; the open storefront tab updates without reload |
| 12 | Reduced motion | Enable "reduce motion" in the OS | Static collage, no movement |
| 13 | Rate limits | Submit the contact form 6 times in an hour; request checkout 11 times in 10 minutes | `429` / friendly "too many" message |
| 14 | Unpaid order expiry | Start checkout, abandon, then run `select public.cancel_unpaid_orders();` after 24h (or edit `created_at` to test) | Order becomes `cancelled` |
| 15 | Theme and content edits are live | Change a color in Website Editor > Theme and publish; edit a section heading | Live site updates immediately; Undo toast restores |

## Known limitations
- I could not run `npm install` or `vite build` in the environment this was written in, so the project has been syntax-checked and its imports verified but never executed. Expect to fix a small number of runtime issues on first run.
- Lighthouse scores, 60 fps on real phones and email rendering have not been measured.
- Not built yet: a customer-facing review form (reviews can be approved or hidden in admin, and the table and policies are ready), editable order-email templates in Settings (emails use the branded templates in `supabase/functions/_shared/email.js`), merging a guest wishlist into the account at sign-in, and a generated sitemap for products.
- Account deletion requests arrive as a contact message; deleting the user is a manual step.
- Refunds are recorded in the admin only; send the money from the Paystack dashboard.
