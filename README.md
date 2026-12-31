# KADAM — Premium Footwear & Fashion E-commerce

A production-oriented, fully database-driven e-commerce platform for a footwear/fashion
retailer. Inspired by the *shopping experience* of large retailers (category navigation,
faceted filtering, variant stock, flexible checkout) — but with an **original brand,
design, and codebase**, and a far more flexible admin control system for exactly how many
orders are accepted, which sizes are available, which payment methods are allowed, and
under what conditions.

> **Brand:** KADAM (fictional). All copy, imagery references and design are original.

---

## Screenshots

Live at **[alphavibes.online](https://alphavibes.online/)**.

| Desktop | Mobile |
|---------|--------|
| <img src="screenshots/home-desktop.png" width="100%" alt="Alpha Vibes homepage — desktop" /> | <img src="screenshots/home-mobile.png" width="260" alt="Alpha Vibes homepage — mobile" /> |

**Product page**

<img src="screenshots/product.png" width="100%" alt="Product page — Alpha Vibes" />

**Checkout (fully in Bangla)**

<img src="screenshots/checkout.png" width="100%" alt="Checkout page in Bangla" />

---

## Tech stack

| Layer      | Choice                                             |
|------------|----------------------------------------------------|
| Framework  | Next.js 15 (App Router, React 19, TypeScript)      |
| Styling    | Tailwind CSS 3 + a custom editorial design system  |
| Database   | Prisma ORM · SQLite (dev) → PostgreSQL (prod)      |
| Auth       | JWT sessions (jose) in httpOnly cookies + bcrypt   |
| Validation | Zod (API bodies) + centralized server-side rules   |

Switching to Postgres for production is a one-line change in `prisma/schema.prisma`
(`provider = "postgresql"`) plus the `DATABASE_URL`.

---

## Getting started

```bash
npm install            # install deps (also runs prisma generate)
npm run db:push        # create the SQLite schema
npm run db:seed        # seed demo catalog, settings, payment methods, etc.
npm run dev            # http://localhost:3000
```

Useful scripts: `npm run db:reset` (wipe + reseed), `npm run db:studio` (Prisma Studio),
`npm run build`, `npm start`.

### Demo accounts (created by the seed)

| Role     | Email                    | Password      |
|----------|--------------------------|---------------|
| Admin    | `admin@kadam.example`    | `admin123`    |
| Customer | `customer@kadam.example` | `password123` |

Storefront: `/` · Admin console: `/admin`

---

## Architecture

Business logic is **centralized** in `src/lib/*` so the storefront, checkout and admin can
never drift out of sync. The frontend is never trusted for price, stock, discounts, limits
or payment eligibility — everything is re-validated on the server.

```
src/
  lib/
    prisma.ts        Prisma client singleton
    constants.ts     Enum-like vocab (statuses, genders, divisions…) — single source of truth
    auth.ts          Sessions, roles, hashing, requireAdmin/requireUser
    settings.ts      StoreSettings accessor + ordering gate
    order-limits.ts  Daily/hourly/pending capacity + per-customer product limits
    inventory.ts     Transaction-safe stock decrement (oversell-proof) / restore / adjust
    pricing…         effectivePrice, discount helpers (utils.ts)
    promotions.ts    Coupons + automatic promotions (PERCENT/FIXED/BXGY/FREE_SHIPPING)
    payments.ts      Resolves which payment methods are valid for an order context
    shipping.ts      Zone resolution + fee computation (free thresholds, COD fees)
    catalog.ts       Product queries, filters, facets (no N+1)
    cart.ts          Guest + user carts (cookie-safe reads vs. mutations)
    checkout.ts      buildQuote() + placeOrder() — the transactional heart
    orders.ts        Status transitions with stock restoration + timeline
    audit.ts         Audit logging
  app/
    (shop)/          Storefront: home, PLP, PDP, cart, checkout, account, content
    admin/           Admin console (protected by middleware + layout guard)
    api/             Cart, search, checkout quote/place, auth, notify
  components/        Storefront, product, checkout, account & admin UI
  middleware.ts      Edge JWT check protecting /admin/*
prisma/
  schema.prisma      Full relational schema
  seed.ts            Demo data
```

### Key design decisions

- **Variant model** — every product has `Color × Size` variants, each with its own stock.
  Zero stock = not purchasable, shown as out-of-stock, blocked from cart & checkout.
- **Oversell prevention** — stock is decremented with a conditional `updateMany`
  (`where: { stock: { gte: qty } }`) inside a transaction, so two concurrent orders for
  the last unit can never both succeed.
- **Idempotent checkout** — each checkout form carries an idempotency key; a retried or
  double-clicked submission returns the original order instead of creating a duplicate.
- **Everything database-driven** — order limits, payment methods, shipping, promotions,
  store open/closed, COD rules etc. are all rows/settings an admin edits. No business rule
  is hard-coded.

---

## Admin console (`/admin`)

- **Dashboard** — today's orders/revenue, remaining daily capacity, pending/processing/
  delivered/cancelled, low & out-of-stock counts, payment breakdown, recent orders.
- **Order Control** — the command center: store open/closed, accept orders, maintenance,
  guest checkout, emergency pause; daily / hourly / pending limits; max qty per
  order/product/variant; min/max order value; which statuses count toward the limit;
  master COD / online / delivery / express switches; customer messages.
- **Payment Methods** — enable/disable, min/max order, fees, discounts, prepayment %,
  allowed divisions/customer types, instructions. Nothing hard-coded.
- **Products** — CRUD, publish flags, per-product order limits, "online payment only",
  and a **stock grid** to set inventory for every colour/size combination.
- **Inventory** — low-stock, out-of-stock and recent stock movements.
- **Orders** — filter by status, search, full detail with **status timeline** and
  order/payment status updates (cancelling restores stock automatically).
- **Promotions** — coupons & automatic discounts with scope, limits and dates.
- **Shipping** — zones + standard/express rates, COD fees, free-shipping thresholds.
- **Customers** — lifetime value, block/unblock. **Content** — banners & pages.
- **Audit Log** — record of important admin actions.

---

## Verified business scenarios

The following were tested end-to-end against the running server:

| # | Scenario | Result |
|---|----------|--------|
| A | Daily order limit reached → checkout closes | ✅ |
| B/C | Out-of-stock size cannot be added / shown out of stock | ✅ |
| D | Max quantity per product enforced | ✅ |
| E | COD disabled globally → hidden at checkout | ✅ |
| F | COD max order value exceeded → COD hidden | ✅ |
| G | Product set "online payment only" → COD hidden | ✅ |
| H | Duplicate/retried checkout → returns original order | ✅ |
| I | Two buyers, last unit, concurrent → exactly one succeeds, no oversell | ✅ |
| J | Order cancelled → stock restored (transaction-safe) | ✅ |
| K/L | Payment failure / refund → admin payment-status transitions | ✅ |
| M/N | Admin pauses store → checkout closed; resumes → reopens | ✅ |

---

## Security

CSRF-safe httpOnly cookies · role-based middleware on `/admin` · Zod validation on API
inputs · server-side re-validation of price, stock, discount, limits & payment rules ·
transaction-safe stock deduction · duplicate-submission guard · audit logging. No raw card
data is ever stored (payment gateways would handle that via their own tokens).

---

## Production notes

- Set a strong `AUTH_SECRET` and a real `DATABASE_URL` (Postgres recommended).
- Payment gateways (bKash/Nagad/SSLCommerz/card) are modeled and admin-configurable;
  wire their live APIs into `PaymentTransaction` + the `/api/checkout/place` flow.
- Product imagery in the seed uses Unsplash placeholders; replace with owned assets.
