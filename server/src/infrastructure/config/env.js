require('dotenv').config({ quiet: true });

const isTest = process.env.NODE_ENV === 'test';

// JWT_SECRET must come from .env. Tests use a fixed throw-away secret so a fresh
// clone (with no .env file) can still run `npm test`.
const jwtSecret = process.env.JWT_SECRET || (isTest ? 'test-only-secret' : '');

if (!jwtSecret) {
  throw new Error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
}

module.exports = {
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/shelflife_group',
  databaseSsl: process.env.DB_SSL === 'true',
  jwtSecret,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  reservationMinutes: 15,
  cleanupIntervalSeconds: Number(process.env.CLEANUP_INTERVAL_SECONDS) || 60,
};
