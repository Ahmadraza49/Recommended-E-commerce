# Apex — Frontend

Full React + Vite + Tailwind frontend for the Apex AI-powered marketplace,
wired end-to-end to the Apex backend.

## Setup

```bash
npm install
cp .env.example .env   # set VITE_API_URL if backend isn't on localhost:5000
npm run dev             # http://localhost:5173
npm run build            # production build — verified clean
```

Make sure the backend is running first (see `../apex-backend/README.md`) and
seeded with `npm run seed` so there's real data to browse.

## What's wired up

**Auth** — Login, Signup (buyer/seller toggle), Forgot/Reset password, OTP
verification. Token stored in `localStorage`, attached automatically to every
API request via an Axios interceptor (`src/lib/api.js`).

**Shopping** — Product listing with live filters (category, price, sort,
keyword — all synced to the URL), product detail with gallery/variants/AI
review summary/related products, cart, checkout with shipping + payment
method, order confirmation, order tracking with a status timeline, wishlist.

**Seller** — Store onboarding (`/sell/start` — upgrades a buyer to seller),
dashboard with overview stats, product CRUD, order status management, and an
AI Insights tab (Gemini-generated restocking/pricing notes).

**Admin** — Platform overview stats, user management, seller verification,
all-orders view.

**AI** — A floating chat widget on every page (`src/components/ChatWidget.jsx`),
a dedicated Smart Search page (`/search`) that turns natural language into
filtered results, and AI review summaries on product pages.

**Design system** — Same tokens as before (ink/paper/signal blue, General
Sans + Inter + JetBrains Mono), now fully applied across every new page —
forms, dashboards, and tables all share the same visual language as the
landing page.

## State management

Three small Zustand stores in `src/store/`:
- `authStore.js` — user, token, login/register/logout, persisted to localStorage
- `cartStore.js` — cart items, fetch/add/update/remove, derived total/count
- `wishlistStore.js` — saved products, toggle add/remove

No Redux, no boilerplate — each store is ~40-60 lines and talks directly to
the API.

## Routing map

| Path | Access | Page |
|---|---|---|
| `/` | Public | Landing page |
| `/login`, `/signup`, `/forgot-password`, `/reset-password/:token`, `/verify-otp` | Public | Auth |
| `/products`, `/products/:slug` | Public | Listing / detail |
| `/search` | Public | AI smart search |
| `/stores/:slug` | Public | Seller storefront |
| `/cart`, `/checkout`, `/orders`, `/orders/:id`, `/wishlist`, `/profile` | Buyer (logged in) | Shopping account pages |
| `/sell/start` | Logged in | Become a seller |
| `/seller/*` | Seller/Admin | Seller dashboard |
| `/admin/*` | Admin | Admin dashboard |

`ProtectedRoute` (`src/components/ProtectedRoute.jsx`) handles both the
"must be logged in" and "must have role X" cases, redirecting to `/login` or
`/` as appropriate.

## Known gaps (same as backend)

- No real payment gateway UI — checkout captures a payment method but there's
  no JazzCash/EasyPaisa/card widget wired to a live processor.
- Product images are entered as comma-separated URLs in the seller form —
  no drag-and-drop upload yet (backend has Cloudinary/Multer installed but
  not wired to a route).
- Coupons aren't applied at checkout yet (model exists on the backend).
