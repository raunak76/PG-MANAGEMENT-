const { neon } = require('@neondatabase/serverless');
const { loadEnvConfig } = require('@next/env');
const fs = require('fs');
const path = require('path');

loadEnvConfig(process.cwd());
const sql = neon(process.env.DATABASE_URL);

async function clean() {
  console.log('Starting data cleanup...');
  try {
    // 1. Delete files in public/uploads/ except my-qr.png
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      for (const file of files) {
        if (file !== 'my-qr.png') {
          try {
            fs.unlinkSync(path.join(uploadsDir, file));
            console.log(`Deleted file: ${file}`);
          } catch (fileErr) {
            console.error(`Failed to delete file: ${file}`, fileErr);
          }
        }
      }
    }

    // 2. Clean tables in correct order of foreign keys / cascading
    const tablesToTruncate = [
      'transaction_proofs',
      'payment_requests',
      'invoices',
      'billing_history',
      'payments',
      'complaints',
      'broadcast_reads',
      'broadcasts',
      'expenses',
      'visitors',
      'room_transfers',
      'mess_feedback',
      'students',
      'subscriptions'
    ];

    for (const table of tablesToTruncate) {
      await sql.query(`TRUNCATE TABLE ${table} CASCADE`);
      console.log(`Truncated table: ${table}`);
    }

    // 3. Reset room statuses to 'available'
    await sql.query(`UPDATE rooms SET status = 'available'`);
    console.log(`Reset all rooms status to 'available'`);

    // 4. Clean fake users (keeping real admins/super-admins)
    await sql.query("DELETE FROM users WHERE email = 'mfake9877@gmail.com'");
    console.log(`Deleted fake user: mfake9877@gmail.com`);

    console.log('Cleanup completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error during cleanup:', err);
    process.exit(1);
  }
}

clean();
