// C:\Users\Raunak Kumar\OneDrive\Desktop\PG MANAGEMENT\my-apps\scratch\fix_student_admin.js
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
  console.log("Updating database...");
  try {
    // 1. Get the admin who has the active premium/pro subscription
    const activeSubs = await sql`
      SELECT id, user_id as "userId", plan_id as "planId", status, end_date as "endDate"
      FROM subscriptions
      WHERE plan_id IN ('premium', 'pro') AND status IN ('active', 'trial')
    `;
    console.log("Active premium/pro subscriptions:", activeSubs);

    if (activeSubs.length > 0) {
      const activeAdminId = activeSubs[0].userId;
      console.log(`Setting admin_id to ${activeAdminId} for all students with null admin_id...`);
      const updateResult = await sql`
        UPDATE students
        SET admin_id = ${activeAdminId}
        WHERE admin_id IS NULL OR admin_id = 'mock-admin-id'
      `;
      console.log("Update completed successfully!");
    } else {
      console.log("No active premium/pro subscription found in the system to link.");
    }

    const students = await sql`SELECT id, student_id as "studentId", name, admin_id as "adminId", status FROM students`;
    console.log("\nSTUDENTS AFTER UPDATE:");
    console.table(students);

  } catch (err) {
    console.error(err);
  }
}

main();
