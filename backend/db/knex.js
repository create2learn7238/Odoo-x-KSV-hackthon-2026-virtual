require('dotenv').config();
const knex = require('knex');

const NEON_CONNECTION_STRING =
  process.env.DATABASE_URL ||
  'postgresql://neondb_owner:npg_kcXE5UfbTSu7@ep-snowy-night-aou6kqm1-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const db = knex({
  client: 'pg',
  connection: {
    connectionString: NEON_CONNECTION_STRING,
    ssl: { rejectUnauthorized: false },
  },
  pool: { min: 2, max: 10 },
  migrations: { tableName: 'knex_migrations', directory: './migrations' },
});

module.exports = db;
