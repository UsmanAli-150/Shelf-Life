# ShelfLife: Near-Expiry Food Marketplace

Web Engineering (CSWT-378L) group semester project.

Local stores list food that is close to its expiry time. The price drops automatically as the expiry gets closer.
Customers reserve an item (it is held for 15 minutes), pay with a mock gateway, and collect it with a 4-digit pickup code.
Stores can also sell **Mystery Rescue Boxes**: a surprise bundle at about 40% of its value.

| Part | Technology |
|---|---|
| Frontend (`client/`) | React 19, Vite, React Router, Redux Toolkit (`createAsyncThunk`), `useOptimistic`, Tailwind CSS, framer-motion, TanStack Table |
| Backend (`server/`) | Node.js, Express 5, Clean Architecture (domain / application / infrastructure / presentation), JWT auth with roles, TypeORM, PostgreSQL |
| Tests | Jest + Supertest (server), Vitest + React Testing Library (client), Cypress (end to end) |
| Deployment | Render (API + PostgreSQL, `render.yaml`) and Vercel (frontend, `client/vercel.json`) |

---

## 1. Run it on your computer

You need **Node.js 20+** and **PostgreSQL 14+** installed.

### Step 1: create the database

Open pgAdmin or `psql` and run:

```sql
CREATE DATABASE shelflife_group;
```

### Step 2: start the backend

```bash
cd server
npm install
copy .env.example .env        # Windows   (Mac/Linux: cp .env.example .env)
```

Open `server/.env` and set:

- `DATABASE_URL`: put your PostgreSQL password in place of `YOUR_PASSWORD`
- `JWT_SECRET`: any long random text (never share it or commit it)

Then:

```bash
npm run migrate    # creates the tables
npm run seed       # adds demo stores, products, boxes and orders
npm run dev        # API on http://localhost:5000
```

### Step 3: start the frontend (new terminal)

```bash
cd client
npm install
npm run dev        # open http://localhost:5173
```

The client forwards every `/api` request to the server on port 5000, so no extra setup is needed.

### Demo logins (no password is written in this repository)

The seed creates 3 store owners and 2 customers (`owner@shelflife.com`, `greenbasket@shelflife.com`,
`sweetspot@shelflife.com`, `customer@example.com`, `ayesha@example.com`). Their passwords are **not** in the code:

- **On your own computer**, `npm run seed` generates random passwords and prints them once in the terminal.
  To choose your own (12 or more characters), set `DEMO_OWNER_PASSWORD` and `DEMO_CUSTOMER_PASSWORD` before seeding.
- **On Render**, type those two variables in the dashboard (Environment). They are never printed in the logs.
- **To change the passwords later without deleting any data:** `npm run demo:passwords` (set both variables first).

Product expiry times are set relative to when you run the seed, so run `npm run seed` again before a demo to get fresh deals.
(`npm run seed` deletes everything in the database first.)

### Run the tests

```bash
cd server && npm test             # Jest + Supertest on in-memory data (no database needed)
cd server && TEST_DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/shelflife_test npm run test:integration
                                  # the PostgreSQL tests: races, deadlocks, rollbacks (DROPS every table in that
                                  # database, so its name must contain "test")
cd client && npm test             # Vitest + React Testing Library
cd client && npm run lint
CYPRESS_CUSTOMER_EMAIL=... CYPRESS_CUSTOMER_PASSWORD=... npm run cy:open   # Cypress (keep both servers running)
```

The in-memory tests cannot show row-locking or rollbacks, so `server/tests/integration/postgres.test.js` runs the
critical scenarios on a real PostgreSQL database: 12 shoppers racing for 3 units; reserve, remove and cleanup running
at the same time (no deadlock, and no stock created or lost); removing one hold twice at once; checkout racing cleanup;
registration rolling back the user when the store fails; and the Mystery Box and expiry rules.

---

## 2. Features

**Customers**
- Home page with live deal counts, categories and the biggest discounts
- Products page (`/products`): search (press `/` to jump to it), category filter, sort, loading skeletons, and a **Cards / Table** switch (the table is TanStack Table with sorting and pagination)
- Live countdown on every product (green, then orange, then red as expiry gets close)
- Product page with a "How this price drops" table that highlights the current tier
- Reserve with an optimistic update (`useOptimistic`): the stock is held on the server for 15 minutes
- Cart kept on the server, so it survives a reload; each line has its own hold timer
- Checkout with mock Card / JazzCash / EasyPaisa / Pay at Pickup, then an order code and a pickup code
- My Orders with the pickup code and kg of food rescued
- Mystery Boxes: contents stay hidden until you buy; then the box shakes, opens and reveals its items with confetti

**Store owners** (protected `/dashboard` portal)
- Overview: stock, urgent items, recent orders, impact progress
- Inventory: TanStack table with sorting (by expiry by default), category filter, search and pagination; add, edit and delete products with a photo upload
- Mystery Box builder: pick 2–12 items and see the worth and price before creating; delete an unsold box to restock its items
- Impact Analytics: food saved, money recovered, CO₂ avoided, and an animated 7-day chart

**Security**
- Passwords hashed with bcrypt; JWT tokens; role checks on every protected route
- Owners only see and change their own store's data
- Reservations use database row locks (`SELECT … FOR UPDATE`), so two people can never buy the last item
- Expired holds are released automatically every minute
- Helmet headers, CORS limited to the client address, rate limit on login and register

### Discount tiers

| Time left | Discount |
|---|---|
| More than 48 h | 10% |
| 24–48 h | 20% |
| 12–24 h | 30% |
| 6–12 h | 40% |
| 2–6 h | 55% |
| 2 h or less | 70% |
| Expired | not sold |

Prices are rounded down to the nearest Rs. 5.

---

## 3. Who did what

| Member | Responsibility | Main files |
|---|---|---|
| **Sania** | PostgreSQL + TypeORM, schema and migration, row locking, seed data, deployment | `server/src/infrastructure/db/` (entities, migration, `data-source.js`, `seed.js`), `server/src/infrastructure/repositories/typeorm/`, the locking in `TypeOrmProductRepository.findByIdForUpdate`, `render.yaml` |
| **Usman** | Repository interfaces (ports), pricing engine, mystery box generator, business services, unit tests | `server/src/application/ports/`, `server/src/domain/pricing.js`, `server/src/domain/mysteryBox.js`, `server/src/application/services/` (ReserveItem, Checkout, ReservationCleanup, MysteryBox, Inventory, Analytics), `server/src/infrastructure/payments/MockPaymentGateway.js`, `server/tests/unit/` (incl. `architecture.test.js`) |
| **Bia** | Express server, JWT login, roles, all API endpoints (incl. `/api/users`, `/api/profile`, `/api/ping`), Supertest API tests, UserService tests | `server/src/presentation/` (app, routes, middleware), `server/src/application/services/UserService.js`, `server/tests/api/`, `server/tests/UserService.test.js`, `server/tests/unit/UserService.mock.test.js` |
| **Maira** | Vite + React + Tailwind setup, router and pages, countdown timer, protected routes, `useRef` focus, RTL tests | `client/src/App.jsx`, `client/src/pages/` (Home, Products, ProductDetails, Login, Register, About), `client/src/components/products/` (CountdownTimer, ProductTable), `client/src/routes/ProtectedRoute.jsx`, `client/src/pages/Products.test.jsx` |
| **Ibtisaam** | Redux store and slices (`configureStore`, `createAsyncThunk`, `counterSlice`), `useOptimistic` Reserve button, Cart, Checkout, Orders, customer Mystery Boxes with the reveal animation, Cypress test | `client/src/app/store.js`, `client/src/features/`, `client/src/components/cart/ReserveButton.jsx`, `client/src/pages/Cart.jsx`, `Checkout.jsx`, `Orders.jsx`, `MysteryBoxes.jsx`, `client/cypress/e2e/cart.cy.js` |
| **Tahir** | Protected owner dashboard, TanStack inventory table, mystery box form, Impact Analytics, Vercel deployment | `client/src/owner/` (layout, sidebar, Overview, Inventory, MysteryBoxes, Analytics), `client/vercel.json` |

---

## 4. Course outline coverage (CSWT-378L)

| Week | Outline task | Where it is |
|---|---|---|
| 1 | `let`/`const`, destructuring, template literals, arrow functions, default parameters, `map`/`filter`/`reduce` on products | Everywhere, e.g. `client/src/pages/Orders.jsx` (totals with `reduce`), `server/src/domain/mysteryBox.js` |
| 2 | Classes with inheritance, `Promise.all`, async/await with try/catch, `?.` and `??` | Repository classes `extends` their interfaces in `application/ports/`; `Promise.all` in `owner/layouts/OwnerLayout.jsx` and `pages/Home.jsx`; async/await with try/catch in the Redux thunks (`client/src/features/`) |
| 3 | Express project, folders `domain / application / infra / routes`, `GET /ping → pong` | `server/src/` layers (see `server/src/README.md`), `GET /api/ping` |
| 4 | PostgreSQL with TypeORM, User entity + migration, repository pattern | `infrastructure/db/entities/User.js`, `migrations/`, `TypeOrmUserRepository.js` |
| 5 | `POST /users`, JWT `/login`, protected `/profile` | `presentation/routes/users.js`, `routes/auth.js`, `middleware/authMiddleware.js` |
| 6 | Jest test for UserService, Supertest for `/users`, mocked repository | `tests/UserService.test.js`, `tests/api/Users.test.js`, `tests/unit/UserService.mock.test.js` (`jest.fn()`) |
| 7 | Vite app, `useState`/`useEffect`, `useRef` focus, `useOptimistic` | `useRef` in `pages/Login.jsx` and `pages/Products.jsx` (press `/`); `useOptimistic` in `components/cart/ReserveButton.jsx` |
| 9 | Routes `/`, `/about`, `/products`; private `/dashboard`; lazy `/about` | `client/src/App.jsx`, `routes/ProtectedRoute.jsx` |
| 10 | `configureStore`, `counterSlice` in the UI, `createAsyncThunk` | `app/store.js`, `features/counter/counterSlice.js` (quantity picker on the product page), `features/products/productsSlice.js` |
| 11 | Table with pagination, sorting, filtering, data from the API | `owner/pages/Inventory.jsx` (TanStack Table) |
| 12 | Product entity with Category relation, `/products` search + filter, `/cart` add/remove | `entities/Product.js`, `routes/products.js`, `routes/cart.js` |
| 13 | Product list from the backend in TanStack Table, search + category filter, Redux cart | `components/products/ProductTable.jsx` (Table view on `/products`), `features/cart/cartSlice.js` |
| 14 | Login API in React, protected `/cart` and `/orders`, mock checkout | `features/auth/authSlice.js`, `App.jsx`, `pages/Checkout.jsx` |
| 15 | RTL test for the product list, Cypress cart test, deploy to Render + Vercel | `pages/Products.test.jsx`, `cypress/e2e/cart.cy.js`, `render.yaml`, `client/vercel.json` (section 5) |

---

## 5. Deploy (Render + Vercel)

Push the project to GitHub first (make sure `server/.env` is **not** pushed: run `git status` and check).

**Backend and database on Render**
1. Render dashboard → **New → Blueprint** → choose the repo. Render reads `render.yaml` and creates the PostgreSQL database and the API.
2. When it asks for `CLIENT_ORIGIN`, enter your Vercel address (e.g. `https://shelflife-group.vercel.app`). You can fill it in after step 4 too: Render → the service → Environment.
3. Also type `DEMO_OWNER_PASSWORD` and `DEMO_CUSTOMER_PASSWORD` (12+ characters each) when Render asks. Never use the same ones as in any screenshot or document.
   Render creates `JWT_SECRET` by itself. On every start it runs the migration, adds demo data **only if the database is empty**, then starts the API.
   Check it: open `https://<your-api>.onrender.com/api/ping`. It should say `pong`.

**Frontend on Vercel**
4. Vercel → **Add New Project** → choose the repo → set **Root Directory** to `client`.
5. Add the environment variable `VITE_API_URL` = `https://<your-api>.onrender.com/api` and deploy.
   `client/vercel.json` makes page refreshes on routes like `/products` work (no 404).
6. If you added `CLIENT_ORIGIN` on Render after this, redeploy the Render service once.

The free Render plan sleeps after 15 minutes without visitors, so the first request after a break can take about a minute.

---

## 6. API summary

All routes are under `/api`. Routes marked 🔒 need `Authorization: Bearer <token>`.

| Method | Route | Who |
|---|---|---|
| GET | `/ping` | anyone (health check, answers `pong`) |
| POST | `/auth/register` (also `/users`), `/auth/login` | anyone |
| GET | `/auth/me` (also `/profile`) | 🔒 any user |
| GET | `/products?search=&category=&sort=`, `/products/:id`, `/categories` | anyone |
| GET / POST / DELETE | `/cart`, `/cart/:reservationId` | 🔒 customer |
| POST | `/checkout` `{ paymentMethod }` | 🔒 customer |
| GET | `/orders`, `/orders/:id` | 🔒 customer (own orders only) |
| GET | `/mystery-boxes` | anyone (contents hidden) |
| POST | `/mystery-boxes/:id/buy` | 🔒 customer (contents revealed) |
| GET / POST / PUT / DELETE | `/owner/products…`, `/owner/mystery-boxes…` | 🔒 store owner (own store only) |
| GET | `/owner/orders`, `/owner/analytics` | 🔒 store owner |

---

## 7. Notes

- Payments are **mock only**: no real money is ever taken. The gateway sits behind one class (`MockPaymentGateway`), so a real one could replace it later.
- Never commit `server/.env`. It is listed in `.gitignore`.
- **Locking rule** (reserve, remove and cleanup all follow it, so they cannot deadlock): lock the product rows first, in ascending id order, then the reservation rows; after taking a lock, read the row again.
- The checkout page never asks for a card number, expiry, CVC or phone number, and the login page has no ready-made passwords.
- Product photos are from Unsplash; see `client/public/images/CREDITS.md`.
