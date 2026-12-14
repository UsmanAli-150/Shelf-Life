// npm run migrate          -> applies every new migration
// node src/infrastructure/db/migrate.js --revert -> undoes the last one
const dataSource = require('./data-source');

(async () => {
  await dataSource.initialize();
  if (process.argv.includes('--revert')) {
    await dataSource.undoLastMigration();
    console.log('Reverted the last migration.');
  } else {
    const done = await dataSource.runMigrations();
    console.log(done.length ? `Applied: ${done.map((m) => m.name).join(', ')}` : 'Database is already up to date.');
  }
  await dataSource.destroy();
})().catch((error) => {
  console.error('Migration failed:', error.message);
  process.exit(1);
});
