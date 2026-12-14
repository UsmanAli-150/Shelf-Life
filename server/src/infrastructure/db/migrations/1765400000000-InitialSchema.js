/**
 * Creates every ShelfLife table (Sania).
 * Run with: npm run migrate     Undo with: node src/infrastructure/db/migrate.js --revert
 */
module.exports = class InitialSchema1765400000000 {
  name = 'InitialSchema1765400000000';

  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE users (
        id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name          varchar(80)  NOT NULL,
        email         varchar(160) NOT NULL UNIQUE,
        password_hash varchar(100) NOT NULL,
        role          varchar(20)  NOT NULL CHECK (role IN ('customer', 'storeOwner')),
        created_at    timestamptz  NOT NULL DEFAULT now()
      )`);

    await queryRunner.query(`
      CREATE TABLE stores (
        id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        owner_id   uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        name       varchar(100) NOT NULL,
        area       varchar(80)  NOT NULL,
        created_at timestamptz  NOT NULL DEFAULT now()
      )`);

    await queryRunner.query(`
      CREATE TABLE categories (
        id   serial PRIMARY KEY,
        name varchar(60) NOT NULL,
        slug varchar(60) NOT NULL UNIQUE
      )`);

    await queryRunner.query(`
      CREATE TABLE products (
        id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        store_id       uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        category_id    int  NOT NULL REFERENCES categories(id),
        name           varchar(120) NOT NULL,
        description    text NOT NULL DEFAULT '',
        image_url      text,
        original_price int  NOT NULL CHECK (original_price > 0),
        quantity       int  NOT NULL CHECK (quantity >= 0),
        weight_grams   int  NOT NULL DEFAULT 500 CHECK (weight_grams > 0),
        expires_at     timestamptz NOT NULL,
        is_active      boolean NOT NULL DEFAULT true,
        created_at     timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`CREATE INDEX products_listing_idx ON products (is_active, expires_at)`);
    await queryRunner.query(`CREATE INDEX products_store_idx ON products (store_id)`);

    await queryRunner.query(`
      CREATE TABLE reservations (
        id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        product_id uuid NOT NULL REFERENCES products(id),
        quantity   int  NOT NULL CHECK (quantity BETWEEN 1 AND 5),
        unit_price int  NOT NULL CHECK (unit_price > 0),
        status     varchar(12) NOT NULL CHECK (status IN ('active', 'expired', 'converted', 'cancelled')),
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`CREATE INDEX reservations_user_idx ON reservations (user_id, status)`);
    await queryRunner.query(`CREATE INDEX reservations_expiry_idx ON reservations (status, expires_at)`);

    await queryRunner.query(`
      CREATE TABLE mystery_boxes (
        id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        store_id     uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        title        varchar(100) NOT NULL,
        price        int NOT NULL CHECK (price > 0),
        worth        int NOT NULL CHECK (worth > 0),
        item_count   int NOT NULL CHECK (item_count > 0),
        weight_grams int NOT NULL,
        items        jsonb NOT NULL,
        status       varchar(12) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'sold')),
        buyer_id     uuid REFERENCES users(id) ON DELETE SET NULL,
        created_at   timestamptz NOT NULL DEFAULT now(),
        sold_at      timestamptz
      )`);

    await queryRunner.query(`
      CREATE TABLE orders (
        id                serial PRIMARY KEY,
        user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        total             int  NOT NULL CHECK (total >= 0),
        payment_method    varchar(20) NOT NULL CHECK (payment_method IN ('card', 'jazzcash', 'easypaisa', 'cash')),
        payment_status    varchar(20) NOT NULL CHECK (payment_status IN ('paid', 'pay_at_pickup')),
        payment_reference varchar(60),
        status            varchar(20) NOT NULL DEFAULT 'confirmed'
                          CHECK (status IN ('confirmed', 'ready', 'completed', 'cancelled')),
        pickup_code       varchar(4) NOT NULL,
        created_at        timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`CREATE INDEX orders_user_idx ON orders (user_id, created_at DESC)`);

    await queryRunner.query(`
      CREATE TABLE order_items (
        id             serial PRIMARY KEY,
        order_id       int  NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        store_id       uuid NOT NULL REFERENCES stores(id),
        product_id     uuid REFERENCES products(id) ON DELETE SET NULL,
        mystery_box_id uuid REFERENCES mystery_boxes(id) ON DELETE SET NULL,
        name           varchar(120) NOT NULL,
        quantity       int NOT NULL CHECK (quantity > 0),
        unit_price     int NOT NULL CHECK (unit_price >= 0),
        weight_grams   int NOT NULL
      )`);
    await queryRunner.query(`CREATE INDEX order_items_store_idx ON order_items (store_id)`);
  }

  async down(queryRunner) {
    for (const table of ['order_items', 'orders', 'mystery_boxes', 'reservations', 'products', 'categories', 'stores', 'users']) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table}`);
    }
  }
};
