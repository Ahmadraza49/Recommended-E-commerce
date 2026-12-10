# Apex Backend

Node.js + Express + MongoDB backend for the Apex AI-powered marketplace.

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env`:
- `MONGO_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — any long random string
- `GEMINI_API_KEY` — free key from https://aistudio.google.com/app/apikey
  (needed for chatbot, smart search, recommendations, review summaries)

## Seed the database

Populates 6 categories with 15–20 products each (~100 products), 6 verified
seller stores, 1 admin, and 1 demo buyer.

```bash
npm run seed
```

Demo logins after seeding:

| Role   | Email                 | Password      |
|--------|------------------------|---------------|
| Admin  | admin@apex.demo       | admin12345    |
| Buyer  | buyer@apex.demo       | buyer12345    |
| Seller | seller1@apex.demo     | seller12345   |
| Seller | seller2@apex.demo ... | seller12345   |

To wipe everything: `npm run seed:destroy`

## Run

```bash
npm run dev     # nodemon, http://localhost:5000
```

Health check: `GET /api/health`

## API map

| Area | Base route | Notes |
|---|---|---|
| Auth | `/api/auth` | register, login, OTP, forgot/reset password |
| Products | `/api/products` | CRUD, search/filter/pagination, reviews, AI review summary |
| Cart | `/api/cart` | add/update/remove/clear |
| Orders | `/api/orders` | place, track, status updates, seller order view |
| Wishlist | `/api/wishlist` | toggle add/remove |
| Stores | `/api/stores` | create store (buyer → seller), public storefront, follow |
| AI | `/api/ai` | `/chat`, `/smart-search`, `/recommendations`, `/seller-insights` |
| Admin | `/api/admin` | overview stats, users, sellers, all orders |
| Notifications | `/api/notifications` | list, mark read |

All private routes need `Authorization: Bearer <token>` (returned from
`/api/auth/login` or `/api/auth/register`).

## AI features — how they work

All AI logic lives in `src/services/aiService.js`, using Google Gemini
(`gemini-1.5-flash` by default, configurable via `GEMINI_MODEL`):

- **Chatbot** (`POST /api/ai/chat`) — conversational shopping assistant with
  order/shipping/return context.
- **Smart Search** (`POST /api/ai/smart-search`) — turns a query like *"I need
  a gaming laptop under Rs 200,000"* into structured filters, then queries
  MongoDB with them.
- **Recommendations** (`GET /api/ai/recommendations`) — ranks candidate
  products against a user's recently-viewed/category signals.
- **Review Summaries** (`GET /api/products/:id/reviews/summary`) — condenses
  all reviews into 3 short insights instead of showing hundreds.
- **Seller Insights** (`GET /api/ai/seller-insights`) — plain-English
  restocking/pricing/trend notes from a seller's own product data.

Without a `GEMINI_API_KEY` these endpoints return a clear error telling you
to add one — nothing fails silently.

## Email — OTP and password reset

`src/services/emailService.js` sends real emails via `nodemailer` if SMTP is
configured in `.env`. If `SMTP_HOST`/`SMTP_USER` are left blank, it falls
back to logging the OTP / password-reset code to the console — so local dev works with
zero email setup.

For testing without sending real emails, use [Mailtrap](https://mailtrap.io)
(free sandbox inbox — nothing ever reaches a real address):

```dotenv
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=<from your Mailtrap inbox settings>
SMTP_PASS=<from your Mailtrap inbox settings>
EMAIL_FROM=Apex <no-reply@apex.demo>
```

For real delivery, Gmail SMTP works too (`smtp.gmail.com`, port `587`,
requires a Google **App Password**, not your normal password).

## What's not built yet (next modules)

- Payment gateway integration (JazzCash/EasyPaisa/Card) — `paymentMethod` is
  captured on the order, but no real gateway is wired in yet.
- Image upload to Cloudinary (`multer` + `cloudinary` are installed, routes
  not wired — images are resized in the browser or given as URLs).
- In-app return requests.

