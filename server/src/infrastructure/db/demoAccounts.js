/**
 * Demo accounts and their passwords.
 *
 * No password is written in the source code. They come from two environment
 * variables, or are generated randomly when the variables are missing:
 *   DEMO_OWNER_PASSWORD     (all three store owners)
 *   DEMO_CUSTOMER_PASSWORD  (both customers)
 * A password must be at least 12 characters.
 */
const crypto = require('crypto');

const MIN_LENGTH = 12;
const DEMO_OWNER_EMAILS = ['owner@shelflife.com', 'greenbasket@shelflife.com', 'sweetspot@shelflife.com'];
const DEMO_CUSTOMER_EMAILS = ['customer@example.com', 'ayesha@example.com'];

const randomPassword = () => crypto.randomBytes(15).toString('base64url');

function readPassword(name) {
  const value = process.env[name];
  if (value === undefined || value === '') return null;
  if (value.length < MIN_LENGTH) throw new Error(`${name} must be at least ${MIN_LENGTH} characters long.`);
  return value;
}

/** Uses the environment variables when set, otherwise a random password. */
function resolveDemoPasswords() {
  const owner = readPassword('DEMO_OWNER_PASSWORD');
  const customer = readPassword('DEMO_CUSTOMER_PASSWORD');
  return {
    owner: owner || randomPassword(),
    customer: customer || randomPassword(),
    generated: { owner: !owner, customer: !customer },
  };
}

module.exports = { resolveDemoPasswords, readPassword, DEMO_OWNER_EMAILS, DEMO_CUSTOMER_EMAILS, MIN_LENGTH };
