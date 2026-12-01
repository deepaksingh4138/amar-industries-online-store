# Supabase Auth setup — Amar Industries

## What this branch adds
- Email/password sign-up, sign-in, sign-out and password reset.
- Customer accounts become active after email confirmation (subject to your Supabase email-confirmation setting).
- Dealer accounts are created with `role=dealer` and `approval_status=pending`.
- Admin is never accepted from browser signup metadata.
- Profile row-level security; users may update only contact/profile fields.
- Admin-only SQL function to approve or reject dealers.

## 1. Create/configure Supabase
1. Create a Supabase project.
2. In Authentication → URL Configuration, set the production Site URL and add your exact deployed URL plus local development URL to Redirect URLs.
3. In Authentication → Providers, enable Email and password. Keep email confirmation enabled for production.
4. Configure SMTP for reliable production confirmation and password-reset email delivery.

## 2. Apply database migration
Run `supabase/migrations/202612010001_auth_foundation.sql` in the Supabase SQL Editor, or apply it with the Supabase CLI.

## 3. Configure the first administrator
1. Register the intended administrator using the normal signup form.
2. Confirm that email address.
3. Run the commented bootstrap UPDATE at the bottom of the migration, replacing `YOUR_ADMIN_EMAIL` with that exact verified email.
4. Do not expose the SQL editor or service-role credentials to the browser.

There is intentionally no public admin-registration path.

## 4. Frontend environment
Create `.env.local` (do not commit real credentials):
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```
Set the same two variables in the production hosting environment, then rebuild/redeploy. The anon/publishable key is intended for browser use with RLS. NEVER use `service_role`, secret, or database passwords in a `VITE_*` variable.

## 5. Test checklist
- Customer signup → email confirmation → sign in → profile role customer/status active.
- Dealer signup → email confirmation → profile role dealer/status pending.
- Pending dealer cannot access dealer-only data; enforce this in RLS on each future dealer table.
- Admin runs `select public.set_dealer_approval('<dealer-user-uuid>', true);` in an authenticated admin session or invokes the RPC from an admin UI.
- Rejected dealer remains blocked.
- Password reset email returns to the account page and allows password update.
- A signup request with `account_type=admin` must still create a customer profile.
- User cannot update their own role or approval status through the Data API.

## Security notes
- Supabase Auth handles password storage and token/session issuance. This app does not read, log or store passwords.
- Supabase JS persists the auth session and refreshes tokens; the app uses PKCE and Supabase's supported client flow.
- The browser uses only the publishable/anon key. RLS is the authorization boundary, not hidden UI.
- The current branch adds the authentication foundation only. It does not yet retrofit checkout/order persistence, add an admin dashboard, or enforce dealer access on future business data tables. Add explicit RLS policies to every protected table before connecting it.
- For higher-security production deployments, consider a same-origin backend/BFF with HttpOnly Secure SameSite cookies; never manually copy access or refresh tokens into localStorage.
