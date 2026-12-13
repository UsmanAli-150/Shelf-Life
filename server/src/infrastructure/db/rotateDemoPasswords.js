/**
 * Changes the demo passwords WITHOUT deleting any data.
 *   DEMO_OWNER_PASSWORD="..." DEMO_CUSTOMER_PASSWORD="..." npm run demo:passwords
 * Run it against the deployed database (use Render's External Database URL and DB_SSL=true).
 */
const bcrypt = require('bcrypt');
const dataSource = require('./data-source');
const { readPassword, DEMO_OWNER_EMAILS, DEMO_CUSTOMER_EMAILS } = require('./demoAccounts');

async function rotate() {
  const owner = readPassword('DEMO_OWNER_PASSWORD');
  const customer = readPassword('DEMO_CUSTOMER_PASSWORD');
  if (!owner || !customer) throw new Error('Set both DEMO_OWNER_PASSWORD and DEMO_CUSTOMER_PASSWORD first.');

  await dataSource.initialize();
  let changed = 0;
  for (const [password, emails] of [[owner, DEMO_OWNER_EMAILS], [customer, DEMO_CUSTOMER_EMAILS]]) {
    const hash = await bcrypt.hash(password, 10);
    // TypeORM's query() returns [rows, affectedCount] for an UPDATE on PostgreSQL
    const result = await dataSource.query('UPDATE users SET password_hash = $1 WHERE email = ANY($2)', [hash, emails]);
    changed += Array.isArray(result) ? result[1] : result.rowCount;
  }
  const expected = DEMO_OWNER_EMAILS.length + DEMO_CUSTOMER_EMAILS.length;
  console.log(`Demo passwords changed for ${changed} of ${expected} demo accounts.`);
  if (changed !== expected) console.log('Some demo accounts do not exist in this database (nothing to change for them).');
  await dataSource.destroy();
}

rotate().catch(async (error) => {
  console.error('Could not change the demo passwords:', error.message);
  if (dataSource.isInitialized) await dataSource.destroy();
  process.exit(1);
});
