# Amar Industries React Storefront (Starter)

A responsive React + Vite storefront prototype for Amar Industries with:
- Product catalogue, search, category filters and price sorting
- Add-to-cart, persistent browser cart, MOQ quantity controls and sample bulk pricing
- Retail vs business checkout form
- Local demo-order saving (browser only)
- WhatsApp enquiry form
- Responsive desktop and mobile layouts

## Run locally

Requirements: Node.js 18+.

```bash
npm install
npm run dev
```

Open the local URL shown by Vite.

To test a production build:

```bash
npm run build
npm run preview
```

## Important before launch

This is a **front-end prototype**, not a production-ready store. It does NOT collect real payments, create server-side orders, reserve stock, email order confirmations, calculate GST/freight, or securely manage customer accounts.

Before accepting real orders:
1. Replace sample product prices and illustrative product artwork with approved product data and actual product photos.
2. Add a secure backend/database for products, customer records, inventory and orders.
3. Integrate a payment provider such as Razorpay or another provider after merchant onboarding.
4. Configure shipping, GST, invoices, refunds, privacy policy, terms and returns.
5. Configure real lead/conversion tracking and test it.
6. Deploy the app to a supported static hosting provider or build pipeline. GitHub Pages can host the static frontend, but it cannot run the backend or process payments itself.

## Product data

The starter catalogue is in `src/App.jsx`, in the `products` array. The listed prices are placeholders and must not be used for live sales.

## Current demo behavior

- Cart persists in browser `localStorage`.
- Checkout stores a demo order in browser `localStorage` only.
- Contact form opens WhatsApp with the enquiry text.
- No customer or order information is sent to Amar Industries servers.


## Supabase authentication foundation

This branch adds email/password authentication for customer and dealer accounts, password reset, a protected account page, and administrator dealer approval.

See [Supabase Auth setup](docs/SUPABASE_AUTH_SETUP.md) before enabling the feature. In summary:
1. Create a Supabase project and apply `supabase/migrations/202612010001_auth_foundation.sql`.
2. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from `.env.example` in local and production environments.
3. Register and confirm the intended administrator, then run the one-time admin bootstrap SQL documented in the migration.
4. Configure Supabase Auth Site URL, Redirect URLs and production email SMTP.
5. Install dependencies with `npm install` and run `npm run build`.

The browser must use only the Supabase publishable/anon key. Never expose a service-role key in frontend environment variables. Database RLS is the security boundary; hiding UI elements is not authorization.

The authentication foundation does not yet migrate demo checkout to server-side orders or add dealer-specific pricing/order tables. Those require their own backend tables and RLS policies before use.
