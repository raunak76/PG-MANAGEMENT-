// C:\Users\Raunak Kumar\OneDrive\Desktop\PG MANAGEMENT\my-apps\scratch\check_students.js
const fs = require('fs');
const path = require('path');
const { neon } = require('@neondatabase/serverless');

// Manually parse .env.local
const envPath = path.join(__dirname, '..', '.env.local');
let databaseUrl = '';
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  const lines = content.split('\n');
  for (const line of lines) {
    const match = line.match(/^\s*DATABASE_URL\s*=\s*(.*)$/);
    if (match) {
      databaseUrl = match[1].trim().replace(/^["']|["']$/g, ''); // strip quotes
      break;
    }
  }
}

if (!databaseUrl) {
  console.error("Could not find DATABASE_URL in .env.local");
  process.exit(1);
}

const sql = neon(databaseUrl);

async function main() {
  console.log("Checking DB records...");
  try {
    const users = await sql`SELECT id, email, name, role FROM users`;
    console.log("\nUSERS IN SYSTEM:");
    console.table(users);

    const subscriptions = await sql`SELECT id, user_id as "userId", plan_id as "planId", status, end_date as "endDate" FROM subscriptions`;
    console.log("\nSUBSCRIPTIONS:");
    console.table(subscriptions);

    const students = await sql`SELECT id, student_id as "studentId", name, admin_id as "adminId", status FROM students`;
    console.log("\nSTUDENTS:");
    console.table(students);
  } catch (err) {
    console.error(err);
  }
}

main();
