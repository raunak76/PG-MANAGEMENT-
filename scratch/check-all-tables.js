const { neon } = require('@neondatabase/serverless');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(process.cwd());
const sql = neon(process.env.DATABASE_URL);

async function check() {
  try {
    const tables = await sql.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log('Tables in DB:', tables.map(t => t.table_name));
    
    for (const t of tables) {
      const columns = await sql.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
      `, [t.table_name]);
      console.log(`\nTable ${t.table_name} columns:`);
      console.log(columns.map(c => `${c.column_name} (${c.data_type})`).join(', '));
    }
  } catch (err) {
    console.error('Check failed:', err);
  }
  process.exit(0);
}

check();
