# Giggle Kart

A mobile-first baby-products storefront and staff workspace built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase. Currency is BDT. The exact supplied logo is in `public/giggle-kart-logo.jpeg`; supplied cover artwork is retained as brand reference, not used as a stretched page background.

## Current implementation

- Live Supabase catalog with nested categories and color/size variants.
- Responsive storefront, category filters, search, product variant picker, cart, and guest checkout.
- Database-side checkout RPC revalidates price and stock, atomically deducts regular inventory, calculates Dhaka-area delivery fees, applies 25% pre-order advances, and accepts an idempotency key.
- `/admin` staff password login, staff authorization, order list/status updates, product visibility toggle, and inventory overview.
- Catalog, orders, and order items use RLS; staff access is guarded by the `is_active_staff()` database function.

This is an initial release, not a claim that every feature in the full business brief is complete. Customer self-service accounts, full product/category authoring, automated online payment gateways, SMS/email, Storage uploads, replacement workflow, reporting, and courier integrations remain future work. bKash/Nagad choices are reference-submission/manual-confirmation workflows only; no payment is simulated or captured by a gateway. Product image records currently point to remote image URLs; uploads and owned image storage are not configured.

## Supabase setup

The connected Supabase project is currently used by the app. The public storefront uses only the publishable key. Never put a service-role key in browser code or a `NEXT_PUBLIC_` variable.

Database objects were created in the connected Supabase database during setup (the database tool manages schema changes; do not create manual migration files in this repository). Initial categories, products, and example variant inventory were seeded there. Public product/category reads are restricted to active rows. Guest orders can only be created through `place_guest_order`; direct anonymous order reads/writes are not granted. Admin reads and writes require an active `staff_members` row.

### Provision the first staff member

1. In Supabase Authentication, create the staff user's account with a unique email/password. Do not enable public sign-up as a way to grant staff access.
2. Copy the new Auth user's UUID from the Supabase dashboard.
3. As the trusted project owner, execute this SQL in the Supabase SQL editor, replacing the UUID and display name:

```sql
INSERT INTO public.staff_members (user_id, display_name, role, active)
VALUES ('AUTH_USER_UUID', 'Shop administrator', 'super_admin', true);
```

4. Visit `/admin` and sign in using that account. Staff membership cannot be created by an ordinary browser session. Keep the project owner credentials private.

The role field is currently a staff classification, not yet a granular custom-permission engine. RLS presently authorizes active staff broadly for catalog administration and order status changes; add permission-specific policies before delegating to lower-trust staff roles.

## Environment variables

See `.env.example`. Public Supabase values are safe for browser use only because RLS protects exposed tables. Service-role, database, payment, messaging, and email secrets are server-only and are not used by the current browser checkout. Configure separate local, Vercel Preview, and Vercel Production values. Never commit `.env.local` or real secrets.

## Deployment notes

1. Push this source to a private GitHub repository and import it into Vercel.
2. Add the public Supabase URL and publishable key in each Vercel environment, along with any future server-only provider secrets.
3. Test the Vercel Preview deployment before promoting Production. Configure the production origin in Supabase Auth redirect allowlists when account flows are added.
4. Use the Vercel-provided `.vercel.app` host initially. For a custom domain, add/purchase it in Vercel, set the DNS records Vercel displays at the registrar, wait for verification, then confirm Vercel has issued SSL and that both apex/`www` hosts resolve as intended. No business domain is assumed here.
5. Vercel Hobby is intended for personal/non-commercial use. A live commercial Giggle Kart store should use a Vercel plan whose current terms permit commercial use (typically Pro); confirm current pricing/terms before launch.

## Operations and backup awareness

- Watch Supabase database, storage, and egress usage in the project dashboard; Free Plan limits are finite and may change. Avoid unbounded catalog queries; the admin list is capped at 100 rows.
- Supabase Free does not provide the same automated backup/uptime assurances as paid plans. Before important changes and regularly thereafter, export the database from Supabase's dashboard or use a trusted PostgreSQL backup workflow, encrypt it, and store it separately. Also retain product image originals and keep a separate copy of order/customer records under an appropriate privacy policy.
- Configure a paid Supabase plan and stronger backup/uptime strategy before relying on this for mission-critical commercial operation. Free projects may be paused for inactivity; check current Supabase terms and status.
- The starting delivery prices are enforced in the database RPC: Dhaka ৳80, Sub-Dhaka ৳130, Outside Dhaka ৳150. They are starter values, not yet admin-editable.

## Development

Next.js 15 App Router / React 19. The standard project scripts are `dev`, `build`, and `start`. Production build and TypeScript checks passed for the current implementation.

## Commercial readiness gaps

Do not treat this initial foundation as a complete production commerce system. Before public launch, finish and test: admin CRUD and granular permissions, customer account/order privacy, payment-reference submission and reconciliation, gateway callbacks, replacement/courier processes, notification providers, owned image storage, rate limiting/abuse controls, order tracking, and a full workflow/security review. Online card/mobile payments are not active and no raw card data is collected.
