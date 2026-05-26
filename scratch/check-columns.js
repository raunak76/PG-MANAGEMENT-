const { neon } = require('@neondatabase/serverless');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(process.cwd());
const sql = neon(process.env.DATABASE_URL);

async function check() {
  try {
    const tables = ['users', 'students', 'organizations', 'subscriptions', 'payments', 'complaints', 'gate_passes'];
    for (const table of tables) {
      console.log(`--- Columns of ${table} ---`);
      const cols = await sql.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
      `, [table]);
      console.log(cols.map(c => `${c.column_name} (${c.data_type})`).join(', '));
    }
  } catch (err) {
    console.error('Check failed:', err);
  }
  process.exit(0);
}

check();
