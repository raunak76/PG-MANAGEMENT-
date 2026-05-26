const { neon } = require('@neondatabase/serverless');
const { loadEnvConfig } = require('@next/env');
loadEnvConfig(process.cwd());

const sql = neon(process.env.DATABASE_URL);

async function run() {
  try {
    console.log('Running database alterations for room_status enum...');
    
    // Check current type values first or add them directly using ADD VALUE IF NOT EXISTS
    // PostgreSQL ADD VALUE cannot be executed in a transaction block, which is fine as neon runs auto-commit query statements
    await sql`ALTER TYPE room_status ADD VALUE IF NOT EXISTS 'partially_occupied';`;
    await sql`ALTER TYPE room_status ADD VALUE IF NOT EXISTS 'full';`;
    
    console.log('Altered enum successfully.');
    
    // Now let's fetch all rooms and recalculate/update their status in the DB
    console.log('Fetching rooms and recalculating statuses...');
    const allRooms = await sql`SELECT r.id, r.room_number, r.type, r.status FROM rooms r;`;
    
    for (const room of allRooms) {
      const activeStudents = await sql`SELECT id FROM students WHERE room_id = ${room.id} AND status = 'active';`;
      const occupancy = activeStudents.length;
      
      const capacityMap = { single: 1, double: 2, triple: 3 };
      const capacity = capacityMap[room.type] || 1;
      
      let newStatus = room.status;
      if (room.status !== 'maintenance') {
        if (occupancy === 0) {
          newStatus = 'available';
        } else if (occupancy >= capacity) {
          newStatus = 'full';
        } else {
          newStatus = 'partially_occupied';
        }
      }
      
      if (newStatus !== room.status) {
        console.log(`Updating Room ${room.room_number}: ${room.status} -> ${newStatus}`);
        await sql`UPDATE rooms SET status = ${newStatus}, updated_at = NOW() WHERE id = ${room.id};`;
      }
    }
    
    console.log('Recalculation complete!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

run();
