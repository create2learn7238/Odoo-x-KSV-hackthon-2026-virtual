require('dotenv').config();

// Ensure password is always a string (fixes SASL auth error)
const dbPassword = String(process.env.DB_PASSWORD || '');

module.exports = {
  development: {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'vendorbridge',
      user: process.env.DB_USER || 'postgres',
      password: dbPassword,
    },
    pool: { min: 2, max: 10 },
    migrations: { tableName: 'knex_migrations', directory: './db/migrations' },
  },
  production: {
    client: 'pg',
    connection: process.env.DATABASE_URL || {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: dbPassword,
      ssl: { rejectUnauthorized: false },
    },
    pool: { min: 2, max: 10 },
    migrations: { tableName: 'knex_migrations', directory: './db/migrations' },
  },
};
