# Apex — AI-Powered Multi-Vendor E-Commerce Platform

Final Year Project — Islamia University of Bahawalpur
By Ahmad Raza · Supervisor: Dr. Umar Ajmal

Full-stack MERN marketplace with AI-powered search, recommendations,
chatbot, and review summaries — built per the SRS/SDD.

```
apex-complete/
  frontend/    React + Vite + Tailwind + Framer Motion + Zustand
  backend/     Node.js + Express + MongoDB + JWT + Gemini AI
```

## Quick start (both together)

**1. Backend first**

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:
- `MONGO_URI` — a free MongoDB Atlas cluster connection string
- `JWT_SECRET` — any long random string
- `GEMINI_API_KEY` — free key from https://aistudio.google.com/app/apikey
  (powers the chatbot, smart search, recommendations, review summaries)

```bash
npm run seed     # populates ~100 products across 6 categories, 6 sellers, 1 admin, 1 buyer
npm run dev       # http://localhost:5000
```

**2. Frontend**

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:5000/api (default is already correct)
npm run dev              # http://localhost:5173
```

Open `http://localhost:5173` — the landing page, product catalog, and AI
search are now live against real seeded data.

## Demo accounts (after seeding)

| Role   | Email               | Password    |
|--------|----------------------|-------------|
| Admin  | admin@apex.demo     | admin12345  |
| Buyer  | buyer@apex.demo     | buyer12345  |
| Seller | seller1@apex.demo   | seller12345 |
| Seller | seller2@apex.demo … seller6@apex.demo | seller12345 |

Log in as a seller to see the seller dashboard with real products/orders.
Log in as admin to see platform-wide stats and user/seller management.

## What's fully working

- Auth: register/login, Google sign-in, JWT, OTP verification (real email via SMTP)
- Password reset by emailed 6-digit code (10-minute expiry, 5 wrong tries lock it, 60 s resend cooldown),
  change password from the profile page, and a "your password was changed" security email
- Product catalog: ~100 seeded products across Electronics, Fashion,
  Home & Living, Watches, Cameras, Gaming — real filtering/search/sort/pagination
- Cart → Checkout → Order placement → Order tracking with status timeline
- Wishlist, reviews (post-delivery), seller storefronts with follow
- Seller dashboard: product CRUD, order status updates, AI insights
- Admin dashboard: overview stats, user/seller/product management, coupons, seller verification
- Coupons: admin creates them, buyers redeem them at checkout (claimed atomically on order)
- Orders are priced on the server (delivery is Rs 250, free above Rs 5,000) and stock is reserved atomically
- AI (Google Gemini): chatbot widget, natural-language smart search,
  AI review summaries, seller analytics
- Recommendation engine (see below)
- Static pages: About, Help/FAQ, Returns, Contact, Careers, Privacy, Terms

## Recommendation engine

Products are recommended without any paid service — it is classic data mining on the
order history, written in `backend/src/services/recommendation*`. Nine techniques:

| # | Technique | What it answers |
|---|-----------|-----------------|
| 1 | **Hybrid score** (used by the site) | Blends the signals below: user group 30%, item-based 15%, association rules 20%, content 25%, popularity 10%; max 3 products per category for variety |
| 2 | **User groups** | Buyers who share at least one purchased product form a group; suggests what the others in the group bought |
| 3 | **K-means clusters** | Buyers are described by the categories they buy from and split into k clusters (k chosen by silhouette score) |
| 4 | **Similar buyers (k-NN, Jaccard)** | The 3 buyers most like you, and what they bought |
| 5 | **Item-item cosine** | Products bought by the same people ("bought together") |
| 6 | **Apriori association rules** | "Orders with A also contain B", ranked by support, confidence and lift |
| 7 | **Text similarity (TF-IDF)** | Products with similar name, brand, category, tags and description |
| 8 | **Trending** | Recent orders count more (7-day half-life), plus a little weight for views |
| 9 | **Because you viewed** | Products similar to what you looked at recently; newer views count more |

The admin **Recommendations** page (Algorithm Lab) shows the buyer groups and compares the
algorithms side by side. An admin can also view the results *as* a chosen buyer
(`?asUser=`). Results are cached for 30 seconds.

## What's stubbed / not yet built

These are flagged clearly in `frontend/README.md` and `backend/README.md`
so nothing is presented as done when it isn't:

- **Payments** — order captures a payment method (COD/JazzCash/EasyPaisa/Card)
  but no live payment gateway is integrated; COD works end-to-end (paid on delivery); the others
  stay "pending" until a gateway is integrated.
- **Image upload** — images are resized in the browser and saved with the record
  (or pasted as a URL); Cloudinary/Multer are installed on the backend but not wired to an upload route.
- **Returns** — the Returns page explains the policy; there is no in-app return request flow yet.
- **Socket.IO real-time notifications** — the server has a Socket.IO instance
  running and a `Notification` model/API, but the frontend doesn't yet
  subscribe to live push events (notifications are fetched on page load, not
  pushed in real time).

## Next logical steps

1. Wire a sandbox payment gateway (JazzCash/EasyPaisa have test/sandbox modes)
2. Add Cloudinary image upload to the seller product form
3. Real-time notifications via the existing Socket.IO server
4. In-app return requests
5. Deploy: frontend → Vercel, backend → Render, DB → MongoDB Atlas
   (all three have generous free tiers, matching the SRS deployment target)
