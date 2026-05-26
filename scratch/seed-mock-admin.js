const { neon } = require('@neondatabase/serverless');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(process.cwd());
const sql = neon(process.env.DATABASE_URL);

async function seed() {
  try {
    console.log('Seeding mock admin...');
    const existing = await sql.query('SELECT id FROM users WHERE id = $1', ['mock-admin-id']);
    
    if (existing.length === 0) {
      await sql.query(`
        INSERT INTO users (id, email, name, role, auth_type, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      `, ['mock-admin-id', 'mockadmin@example.com', 'Mock Admin', 'admin', 'custom']);
      console.log('Mock admin seeded successfully!');
    } else {
      console.log('Mock admin already exists in database.');
    }
  } catch (err) {
    console.error('Seeding failed:', err);
  }
  process.exit(0);
}

seed();
