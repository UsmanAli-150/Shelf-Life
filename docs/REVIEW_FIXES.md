# Review fixes: what changed and why

Every item from the review list was checked against the code first. All ten were real. Each fix has tests.
The new tests were also run on the ORIGINAL code: **7 of the 10 PostgreSQL tests and 8 of the 11 new unit tests failed there**, and they all pass now.
That proves the tests catch the bugs and are not just decoration.

| # | Item | Real? | What was wrong | What changed |
|---|---|---|---|---|
| 1 | Exposed demo-owner passwords (Critical) | Yes | `owner123` / `customer123` were in `seed.js`, `Login.jsx`, the README and on the live login page ("Use demo account"). Anyone could log in to the owner dashboard of the deployed site. | No password is written anywhere. `seed.js` reads `DEMO_OWNER_PASSWORD` / `DEMO_CUSTOMER_PASSWORD` (12+ characters) or generates random ones. In production nothing is printed. New `npm run demo:passwords` changes them without deleting data. Login page: demo button and credentials removed. README table removed. `render.yaml` asks for the two variables. |
| 2 | Card/CVC fields in mock checkout (High) | Yes | The page collected a 16-digit card number, expiry, CVC and a phone number. People might type real data into a fake form. | All of those fields are gone. The page says it is a demo and never to type real payment details. Only `paymentMethod` is sent to the server. |
| 3 | Duplicate Mystery Box selections (High) | Yes | The same product on two lines passed the stock check twice but reduced stock only once (last write won), so units could be sold twice. | Lines for the same product are merged before checking stock. The domain function also refuses duplicates. Products are locked in a fixed order. |
| 4 | Reservation and cleanup locking order (High) | Yes | Reserve and remove locked product then hold. Cleanup locked hold then product (the opposite order), so a deadlock was possible. Remove also read the hold before locking, so remove and cleanup could both put the same stock back (stock created from nothing). | One rule everywhere: product rows first (ascending id), then hold rows, and read again after locking. New repository methods `findByIdForUpdate` and `findExpiredCandidates`. |
| 5 | Registration not transactional (Medium) | Yes | The user was saved, then the store. If the store failed, an owner account without a store stayed behind. Two sign-ups with one email gave a server error. Over-long values gave a server error. | User and store are saved in one transaction. The unique-email error becomes a 409. Length limits give a 400. |
| 6 | Expiry not validated on update (Medium) | Yes | `PUT` accepted a past date, and `null` became 1 January 1970. | Updates and creation use the same rule: in the future, and at most 30 days away. |
| 7 | PostgreSQL integration tests (High) | Yes | The 91 existing tests use in-memory arrays and cannot show locking, deadlocks or rollbacks. | `server/tests/integration/postgres.test.js`: 10 scenarios on a real database (see README). Runs only when `TEST_DATABASE_URL` is set. |
| 8 | Run all tests (High) | Done | | Server: 114 tests pass (104 normal + 10 on real PostgreSQL). Client: 22 pass. |
| 9 | Frontend build and lint (Medium) | Done | | Lint: 0 problems. Production build: succeeds. The built files contain no old credentials or card fields. |
| 10 | Recheck deployed app (High) | **You must do this** | Only you can redeploy. | See "What you still have to do". |

## Files changed

New: `server/src/infrastructure/db/demoAccounts.js`, `server/src/infrastructure/db/rotateDemoPasswords.js`,
`server/tests/unit/reviewFixes.test.js`, `server/tests/integration/postgres.test.js`, `client/src/features/cart/pages/Checkout.test.jsx`, this file.
Edited: `seed.js`, `ReserveItemService.js`, `ReservationCleanupService.js`, `MysteryBoxService.js`, `mysteryBox.js` (domain), `UserService.js`,
`InventoryService.js`, `services/index.js`, `IReservationRepository.js`, `TypeOrmReservationRepository.js`, `createMemoryRepositories.js`,
`Login.jsx`, `Checkout.jsx`, `cart.cy.js`, `render.yaml`, `package.json` (server), `README.md`.

## What you still have to do (the live site is NOT fixed until you do these)

1. **Change the live passwords now.** The deployed database still has the old ones.
   - Render: set `DEMO_OWNER_PASSWORD` and `DEMO_CUSTOMER_PASSWORD` (12+ characters, not used anywhere else).
   - From your laptop, in `server/`: set `DATABASE_URL` to Render's *External* Database URL, `DB_SSL=true`, and both passwords, then run `npm run demo:passwords`.
     (This keeps all data. `npm run seed` would delete everything.)
   - Also change `JWT_SECRET` on Render, so any session created with the old passwords stops working.
2. Push the new code to GitHub (one commit per member's part), then let Render and Vercel redeploy.
3. Run Cypress on your machine: `CYPRESS_CUSTOMER_EMAIL=... CYPRESS_CUSTOMER_PASSWORD=... npm run cy:open`.
4. Recheck the live site (item 10):
   - The login page has no "Use demo account" button, and the old passwords fail.
   - Checkout shows no card, CVC or phone field.
   - Reserve, remove and pay work. `/api/ping` says pong. Refreshing `/products` does not give a 404.
   - Deals are fresh (the seed sets expiry within 70 hours, so refresh the data on the morning of the demo).

## Round 2: client structure and small inconsistencies (14 December)

| Area | Problem found | What changed |
|---|---|---|
| Client folders | Customer pages in `pages/`, owner pages in `owner/pages/`, services and components far from the code that used them | Organised **by feature**: `app/`, `features/<name>/`, `shared/`. 48 files moved with every import rewritten by a script. See `docs/MOVED_FILES.md` and README section 3b. |
| Fonts | Customer pages used **Inter**, the owner pages used **DM Sans** | One font (Inter) everywhere. DM Sans removed from `index.html`. |
| Colours | The owner pages used a different green (`#267344`) from the customer pages (`green-800`, `#166534`) | The owner pages use the same brand green. |
| Wording | Orders said "Card (mock)", checkout said "Card (demo)" | "demo" everywhere. |
| Duplicated code | `formatDate` and `formatDateTime` were the same function | `formatDate` now re-exports the shared one. |
| Dead file | `assets/hero.png` was not used anywhere | Deleted. |
| Big files | `Inventory.jsx` 381 lines, `MysteryBoxes.jsx` 253 lines | Split: `ProductFormModal`, `DeleteProductModal`, `inventoryColumns`, `resizeImage`, `Reveal`. Inventory is now 230 lines. |
| **My own earlier fix** | The expiry check I added rejected any past date. The edit form always sends the old expiry back, so an owner could not change the price or stock of an **expired** product | The server (and the form) check the expiry only when it really changed (a difference under one minute counts as unchanged). A new past date, a date more than 30 days away, and `null` are still refused. Proven on the live API. |
| Sign-up form | The server limits name (80), email (160), password (72), store (100) and area (80), but the form let people type more and then showed an error | The form has the same `maxLength` limits. |
| Tests | The owner Inventory page had no tests | 7 new tests (sorting, search, validation, editing an expired product, delete). Client: 15 to 22 tests. |

## Round 3: stock and expiry bugs, colours, leftovers (14 December, evening)

A second full review tested the app on a **real PostgreSQL database** and found five bugs in the business rules (and a sixth, a deadlock, while testing the fixes).
Each one was reproduced first, then fixed. The 13 new unit tests were also run on the code from Round 2:
**11 of 13 failed there** (the other 2 guard normal edits), and all pass now.

| # | Bug (reproduced on PostgreSQL) | Fix |
|---|---|---|
| 1 | **Owner edit form put reserved stock back.** Owner opens the form (stock 5), a customer reserves 2, owner changes only the price: the form sent the old "5" back, and when the hold ended the shop showed **7** with only 5 real items. | The form now sends **only the fields that changed** (`utils/changedFields.js`). When the stock is changed it also sends `expectedQuantity` (what the form showed); the server locks the product and answers **409** if the real stock moved meanwhile, and the form reloads the numbers. |
| 2 | **Mystery Boxes were sold after their food expired** (tested: sold 2 hours after expiry). | New migration `1766000000000-BoxExpiry.js` adds `mystery_boxes.expires_at` = the earliest expiry of the items (existing boxes are filled in from their products). Expired boxes are not listed, cannot be bought (409), show "Expired" to the owner, and do not count as active in analytics. Customers see a "Time left to buy" countdown. |
| 3 | **Food that expired during the 15-minute hold could still be paid for.** | A hold now ends at `min(15 minutes, the food's expiry)`. Checkout also re-checks every item and refuses expired ones (409). |
| 4 | **A product the owner deleted could still be bought from a cart.** | Deleting now runs in one transaction: lock the product, cancel every active hold on it, then hide it. Checkout also refuses inactive products (409). |
| 5 | **A customer could hold stock forever** by adding one more every 14 minutes (each add restarted the timer). | Adding more keeps the hold's original end time. |
| 6 | **Checkout could deadlock** (PostgreSQL error 40P01, shown to the user as a server error). Checkout locked the cart rows first, while everything else locks the product rows first. Found by the new "owner deletes while shoppers pay" test. | Checkout now follows the same lock order: products first (ascending id), then the holds. A new test races checkout against a delete 15 times; it fails with the old order and passes now. |

Other fixes in this round:

| Area | Problem | What changed |
|---|---|---|
| Colours | About 10 different hand-picked dark greens (`#173F2A`, `#1E603C`, `#69A66C`, ...) on Home, Footer, Mystery Boxes and the Reserve button; `owner.css` had 127 different hex colours, including old greens `#287344`, `#267444`, `#2b7444`; four different page backgrounds | Every colour is now from the Tailwind palette: classes on the customer pages, `var(--color-…)` in `owner.css` (127 colours became 34 palette colours, each kept in its own colour family). One page background (`gray-50`) and one text colour (`gray-800`) everywhere. No hex colours are left in `client/src`. |
| Unreadable button | "View Analytics" on the owner Overview was dark green text on a dark green button (`.owner-app a { color: inherit }` beat `.primary-btn`) | `.owner-app a.primary-btn` keeps white text. |
| Dead CSS | 12 unused classes in `owner.css` from an old owner login page, including `.demo-credentials` | Removed (125 lines). Only selectors that nothing uses were removed. |
| Same file name twice | `features/owner/pages/MysteryBoxes.jsx` and `features/mystery-boxes/pages/MysteryBoxes.jsx` | The owner page is now `BoxBuilder.jsx`. |
| Leftover file | `client/public/icons.svg` from the Vite template | Deleted. |
| Duplicated labels | Checkout had its own payment names ("Pay at **P**ickup") next to `paymentLabels` ("Pay at **p**ickup") | Checkout uses `paymentLabels`; one spelling everywhere. |
| Two import paths | Owner pages got `money`/`formatDate` through a re-export in `ownerData.js` | They import `money`/`formatDateTime` from `shared/lib/format.js` like every other page. |
| Wording | "Mystery Rescue Box" in some places, "Mystery Box" in others; "held for 15 minutes" | "Mystery Box" everywhere; "up to 15 minutes". |
| README | Said "Expired: not sold", which was not true before this round | Now true; README also warns that a free Render database expires after 30 days. |

Tests after Round 3: server **117 pass** (+ **16** on real PostgreSQL, 6 of them new; 5 full runs in a row all passed), client **24 pass**, lint clean, production build OK.
