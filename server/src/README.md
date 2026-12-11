# Server layers (Clean Architecture)

Dependencies point inwards only: `presentation` and `infrastructure` → `application` → `domain`.
`tests/unit/architecture.test.js` fails if an inner layer imports an outer one.

| Layer | Folder | What lives here | Knows about |
|---|---|---|---|
| Domain | `domain/` | Pure business rules: price tiers (`pricing.js`), the Mystery Box generator (`mysteryBox.js`), error types | nothing else |
| Application | `application/services/` | Use cases: register/login, reserve an item, checkout, buy a box, inventory, analytics | domain + ports |
| | `application/ports/` | Repository interfaces (`IProductRepository`, `IReservationRepository`, …) and `IUnitOfWork` | — |
| Infrastructure | `infrastructure/db/` | TypeORM data source, entities, migration, seed | everything inside |
| | `infrastructure/repositories/typeorm/` | PostgreSQL versions of the ports (with row locking) | |
| | `infrastructure/repositories/memory/` | In-memory versions of the ports, used by the tests | |
| | `infrastructure/payments/` | `MockPaymentGateway` | |
| | `infrastructure/config/` | Reads `.env` | |
| Presentation | `presentation/` | Express app, routes, JWT and role middleware, error handler | application |
| Composition root | `server.js` | Connects to PostgreSQL, builds the repositories and services, starts the server | all |
