require('reflect-metadata');
const { DataSource } = require('typeorm');
const config = require('../config/env');
const entities = require('./entities');

// Migrations are listed one by one (not found with a '*.js' pattern), so they
// load from any folder, including Windows paths with spaces or brackets like 'Project (1)'.
const migrations = [require('./migrations/1765400000000-InitialSchema')];

/** The one connection to PostgreSQL (Sania). */
const dataSource = new DataSource({
  type: 'postgres',
  url: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
  entities,
  migrations,
  migrationsTableName: 'migrations',
  synchronize: false, // the schema only changes through migrations
  logging: false,
});

module.exports = dataSource;