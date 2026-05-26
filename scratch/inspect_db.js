const { neon } = require('@neondatabase/serverless');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(process.cwd());
const sql = neon(process.env.DATABASE_URL);

async function inspect() {
  try {
    const users = await sql.query('SELECT id, email, name, role FROM users');
    console.log('Users in DB:', users);
    const students = await sql.query('SELECT id, student_id, name, email FROM students');
    console.log('Students in DB:', students);
    const rooms = await sql.query('SELECT id, room_number, status FROM rooms');
    console.log('Rooms in DB:', rooms);
  } catch (err) {
    console.error('Inspection failed:', err);
  }
  process.exit(0);
}

inspect();
