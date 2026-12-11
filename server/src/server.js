const config = require('./infrastructure/config/env');
const dataSource = require('./infrastructure/db/data-source');
const { TypeOrmUnitOfWork, makeRepositories } = require('./infrastructure/repositories/typeorm/TypeOrmUnitOfWork');
const { buildServices } = require('./application/services');
const MockPaymentGateway = require('./infrastructure/payments/MockPaymentGateway');
const createApp = require('./presentation/app');

async function start() {
  await dataSource.initialize();
  const pending = await dataSource.showMigrations();
  if (pending) console.warn('There are migrations that have not run yet. Run "npm run migrate".');

  const repos = makeRepositories(dataSource.manager);
  const unitOfWork = new TypeOrmUnitOfWork(dataSource);
  const services = buildServices({ repos, unitOfWork, paymentGateway: new MockPaymentGateway() });
  const app = createApp({ repos, services });

  // Release expired 15-minute holds every minute
  services.cleanup.start(config.cleanupIntervalSeconds);

  app.listen(config.port, () => {
    console.log(`ShelfLife server is running on http://localhost:${config.port}`);
  });
}

start().catch((error) => {
  console.error('Could not start the server:', error.message);
  process.exit(1);
});
