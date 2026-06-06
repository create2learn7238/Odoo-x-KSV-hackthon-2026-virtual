require('dotenv').config();
const knex = require('knex');
const path = require('path');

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
  migrations: {
    tableName: 'knex_migrations',
    directory: path.join(__dirname, 'migrations'),
  },
});

async function migrate() {
  try {
    console.log('🔌 Connecting to Neon PostgreSQL...');
    console.log(`   Host: ep-snowy-night-aou6kqm1-pooler.c-2.ap-southeast-1.aws.neon.tech`);
    console.log(`   DB:   neondb`);
    console.log(`   User: neondb_owner`);

    await db.raw('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
    const [batch, log] = await db.migrate.latest();
    if (log.length === 0) {
      console.log('✅ Already up to date');
    } else {
      console.log(`✅ Batch ${batch} run: ${log.length} migrations`);
      log.forEach((m) => console.log('  -', m));
    }
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  }
}

migrate();
