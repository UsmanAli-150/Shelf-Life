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
| 8 | Run all tests (High) | Done | | Server: 112 tests pass (102 normal + 10 PostgreSQL). Client: 15 pass. |
| 9 | Frontend build and lint (Medium) | Done | | Lint: 0 problems. Production build: succeeds. The built files contain no old credentials or card fields. |
| 10 | Recheck deployed app (High) | **You must do this** | I cannot deploy for you. | See "What you still have to do". |

## Files changed

New: `server/src/infrastructure/db/demoAccounts.js`, `server/src/infrastructure/db/rotateDemoPasswords.js`,
`server/tests/unit/reviewFixes.test.js`, `server/tests/integration/postgres.test.js`, `client/src/pages/Checkout.test.jsx`, this file.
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
