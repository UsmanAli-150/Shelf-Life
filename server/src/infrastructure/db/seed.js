/**
 * Demo data (Sania). WARNING: deletes everything in the database first.
 *   npm run seed
 *   npm run seed -- --if-empty   (used when deploying: only seeds a brand-new database)
 *
 * Product expiry times are set relative to "now", so seed again on the day
 * you demo. Products expire between 1 and 70 hours after seeding.
 */
const bcrypt = require('bcrypt');
const { resolveDemoPasswords } = require('./demoAccounts');
const dataSource = require('./data-source');
const { TypeOrmUnitOfWork, makeRepositories } = require('../repositories/typeorm/TypeOrmUnitOfWork');
const { buildServices } = require('../../application/services');
const MockPaymentGateway = require('../payments/MockPaymentGateway');

const HOUR = 60 * 60 * 1000;
const inHours = (h) => new Date(Date.now() + h * HOUR);

const CATEGORIES = [
  { name: 'Bakery', slug: 'bakery' },
  { name: 'Cakes & Desserts', slug: 'cakes-desserts' },
  { name: 'Fruits & Veg', slug: 'fruits-veg' },
  { name: 'Meals & Drinks', slug: 'meals-drinks' },
];

const STORES = [
  {
    owner: { name: 'Daily Bake Owner', email: 'owner@shelflife.com' },
    store: { name: 'Daily Bake Bakery', area: 'D Ground' },
    products: [
      ['Fresh Sourdough Bread', 'bakery', 'sourdough', 400, 3, 1.5, 700, 'Naturally leavened loaf with a crisp crust, baked this morning.'],
      ['French Baguette', 'bakery', 'baguette', 180, 5, 5, 300, 'Long, crusty baguette. Perfect with soup tonight.'],
      ['Soft Dinner Rolls (6)', 'bakery', 'buns', 220, 6, 20, 450, 'Six soft milk rolls, still fresh for tomorrow\'s breakfast.'],
      ['Butter Croissants (4)', 'bakery', 'croissants', 450, 4, 3, 280, 'Flaky all-butter croissants. Warm them for two minutes.'],
      ['Almond Croissants (2)', 'bakery', 'croissantDome', 380, 3, 30, 200, 'Twice-baked croissants filled with almond cream.'],
      ['Blueberry Cupcakes (4)', 'cakes-desserts', 'cupcakesBerry', 520, 4, 9, 360, 'Vanilla cupcakes with fresh blueberries and cream cheese frosting.'],
      ['Berry Cake Slice', 'cakes-desserts', 'cakeSlice', 350, 5, 14, 180, 'A generous slice of layered berry sponge cake.'],
      ['Chocolate Chip Cookies (12)', 'bakery', 'cookies', 300, 8, 60, 400, 'A dozen chewy cookies, baked yesterday.'],
    ],
  },
  {
    owner: { name: 'Green Basket Owner', email: 'greenbasket@shelflife.com' },
    store: { name: 'Green Basket Store', area: 'Susan Road' },
    products: [
      ['Fresh Strawberries (500 g)', 'fruits-veg', 'strawberries', 450, 6, 26, 500, 'Sweet, ripe strawberries. Best eaten within a day.'],
      ['Ripe Apricots (1 kg)', 'fruits-veg', 'apricots', 520, 4, 40, 1000, 'Soft and juicy, ideal for jam or snacking.'],
      ['Blueberry Punnet', 'fruits-veg', 'blueberries', 600, 5, 7, 250, 'Plump blueberries, a few days from their best.'],
      ['Fresh Limes (1 kg)', 'fruits-veg', 'limes', 300, 7, 70, 1000, 'Juicy limes for drinks and cooking.'],
      ['Green Cabbage', 'fruits-veg', 'cabbage', 160, 6, 22, 1200, 'Crisp whole cabbage, slightly marked outer leaves.'],
      ['Berry Smoothie (500 ml)', 'meals-drinks', 'smoothie', 300, 6, 6, 500, 'Blended this morning from surplus berries and banana.'],
    ],
  },
  {
    owner: { name: 'Sweet Spot Owner', email: 'sweetspot@shelflife.com' },
    store: { name: 'Sweet Spot Patisserie', area: 'Gulberg' },
    products: [
      ['Strawberry Tartlets (4)', 'cakes-desserts', 'berryTarts', 600, 4, 2.5, 320, 'Crisp tart shells, vanilla cream and fresh strawberries.'],
      ['Fruit Tartlets (6)', 'cakes-desserts', 'fruitTarts', 750, 3, 11, 420, 'Mixed seasonal fruit on custard tartlets.'],
      ['French Macarons (6)', 'cakes-desserts', 'macarons', 540, 6, 46, 150, 'Six assorted macarons.'],
      ['Cream Slices (2)', 'cakes-desserts', 'creamSlices', 400, 4, 4, 260, 'Layers of puff pastry and vanilla cream.'],
      ['Dessert Cups (2)', 'cakes-desserts', 'dessertCups', 450, 5, 18, 300, 'Chocolate mousse and berry trifle cups.'],
      ['Pancake Stack', 'meals-drinks', 'pancakes', 380, 4, 1, 350, 'Fluffy pancakes with syrup, made for this evening\'s rush.'],
      ['Classic Burger', 'meals-drinks', 'burger', 650, 5, 3.5, 450, 'Grilled beef burger with cheese, cooked this evening.'],
    ],
  },
];

const CUSTOMERS = [
  { name: 'Usman Ali', email: 'customer@example.com' },
  { name: 'Ayesha Khan', email: 'ayesha@example.com' },
];

async function seed() {
  await dataSource.initialize();

  if (process.argv.includes('--if-empty')) {
    const [{ count }] = await dataSource.query('SELECT COUNT(*)::int AS count FROM users');
    if (count > 0) {
      console.log(`Database already has ${count} users, so the demo data was not added.`);
      await dataSource.destroy();
      return;
    }
  }
  const pending = await dataSource.showMigrations();
  if (pending) throw new Error('Run "npm run migrate" first.');

  await dataSource.query(
    'TRUNCATE order_items, orders, mystery_boxes, reservations, products, categories, stores, users RESTART IDENTITY CASCADE',
  );

  const repos = makeRepositories(dataSource.manager);
  const unitOfWork = new TypeOrmUnitOfWork(dataSource);
  const services = buildServices({ repos, unitOfWork, paymentGateway: new MockPaymentGateway() });

  const categories = {};
  for (const c of CATEGORIES) {
    const saved = await dataSource.manager.save('Category', c);
    categories[c.slug] = saved.id;
  }

  const passwords = resolveDemoPasswords(); // from DEMO_*_PASSWORD, or random: never written in the code
  const ownerHash = await bcrypt.hash(passwords.owner, 10);
  const customerHash = await bcrypt.hash(passwords.customer, 10);
  const productsByStore = [];
  for (const entry of STORES) {
    const owner = await repos.users.create({ ...entry.owner, passwordHash: ownerHash, role: 'storeOwner' });
    const store = await repos.stores.create({ ...entry.store, ownerId: owner.id });
    const products = [];
    for (const [name, slug, image, price, qty, hours, grams, description] of entry.products) {
      products.push(
        await repos.products.create({
          storeId: store.id,
          categoryId: categories[slug],
          name,
          description,
          imageUrl: `/images/${image}.jpg`,
          originalPrice: price,
          quantity: qty,
          weightGrams: grams,
          expiresAt: inHours(hours),
          isActive: true,
        }),
      );
    }
    productsByStore.push({ store, products });
  }

  const customers = [];
  for (const c of CUSTOMERS) {
    customers.push(await repos.users.create({ name: c.name, email: c.email, passwordHash: customerHash, role: 'customer' }));
  }

  // Two ready-made Mystery Boxes (they take their items off the shelf)
  const [bakery, , patisserie] = productsByStore;
  await services.boxes.create(bakery.store.id, {
    title: 'Morning Bakery Rescue',
    items: [
      { productId: bakery.products[2].id, quantity: 1 },
      { productId: bakery.products[4].id, quantity: 1 },
      { productId: bakery.products[7].id, quantity: 1 },
    ],
  });
  await services.boxes.create(patisserie.store.id, {
    title: 'Sweet Surprise Box',
    items: [
      { productId: patisserie.products[2].id, quantity: 1 },
      { productId: patisserie.products[4].id, quantity: 1 },
    ],
  });

  // Past orders over the last 7 days, so the owner analytics have something to show
  let made = 0;
  for (let day = 6; day >= 0; day--) {
    for (const { store, products } of productsByStore) {
      const count = 1 + ((day + made) % 3);
      for (let n = 0; n < count; n++) {
        const product = products[(day * 3 + n) % products.length];
        const qty = 1 + ((day + n) % 2);
        const unitPrice = Math.floor((product.originalPrice * 0.5) / 5) * 5;
        const order = await repos.orders.create(
          {
            userId: customers[(day + n) % 2].id,
            total: unitPrice * qty,
            paymentMethod: ['card', 'jazzcash', 'easypaisa', 'cash'][(day + n) % 4],
            paymentStatus: (day + n) % 4 === 3 ? 'pay_at_pickup' : 'paid',
            status: day === 0 ? 'confirmed' : 'completed',
            pickupCode: String(1000 + ((day * 37 + n * 11) % 9000)),
          },
          [{ storeId: store.id, productId: product.id, name: product.name, quantity: qty, unitPrice, weightGrams: product.weightGrams }],
        );
        const when = new Date(Date.now() - day * 24 * HOUR - (n + 1) * 2 * HOUR);
        await dataSource.query('UPDATE orders SET created_at = $1 WHERE id = $2', [when, order.id]);
        made++;
      }
    }
  }

  console.log('Seeded ShelfLife demo data:');
  console.log(`  ${CATEGORIES.length} categories, ${STORES.length} stores, ${STORES.reduce((n, s) => n + s.products.length, 0)} products, 2 mystery boxes, ${made} past orders`);
  // Passwords are printed only on a developer's own machine, never in production logs.
  if (process.env.NODE_ENV === 'production') {
    console.log('  Demo accounts created. Passwords come from DEMO_OWNER_PASSWORD / DEMO_CUSTOMER_PASSWORD (not printed).');
    if (passwords.generated.owner || passwords.generated.customer) {
      console.log('  A random password was used for one or both because the variable was not set. Run "npm run demo:passwords" to set known ones.');
    }
  } else {
    console.log('  Local demo logins (shown once, only on this machine):');
    console.log(`    Customer:    customer@example.com / ${passwords.customer}`);
    console.log(`    Store owner: owner@shelflife.com / ${passwords.owner}  (also greenbasket@ and sweetspot@shelflife.com)`);
  }
  await dataSource.destroy();
}

seed().catch(async (error) => {
  console.error('Seeding failed:', error.message);
  if (dataSource.isInitialized) await dataSource.destroy();
  process.exit(1);
});
