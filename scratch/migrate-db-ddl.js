const { neon } = require('@neondatabase/serverless');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(process.cwd());
const sql = neon(process.env.DATABASE_URL);

async function migrate() {
  try {
    console.log('Starting custom database migration...');

    // 1. Create organizations table if it doesn't exist
    await sql.query(`
      CREATE TABLE IF NOT EXISTS "organizations" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" text NOT NULL,
        "owner_id" text NOT NULL,
        "address" text,
        "city" text,
        "state" text,
        "pincode" text,
        "phone" text,
        "total_rooms" integer DEFAULT 0 NOT NULL,
        "description" text,
        "logo_url" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    console.log('1. "organizations" table verified/created.');

    // 2. Add columns to "users" table
    const columnsToAdd = [
      { name: 'phone', type: 'text' },
      { name: 'password_hash', type: 'text' },
      { name: 'organization_id', type: 'uuid' },
      { name: 'auth_type', type: 'text', default: "'clerk'", notNull: true }
    ];

    for (const col of columnsToAdd) {
      // Check if column already exists
      const colCheck = await sql.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = $1
      `, [col.name]);

      if (colCheck.length === 0) {
        console.log(`Adding column "${col.name}" to users table...`);
        let query = `ALTER TABLE "users" ADD COLUMN "${col.name}" ${col.type}`;
        if (col.default) {
          query += ` DEFAULT ${col.default}`;
        }
        if (col.notNull) {
          query += ` NOT NULL`;
        }
        await sql.query(query);
        console.log(`Column "${col.name}" added.`);
      } else {
        console.log(`Column "${col.name}" already exists in users table.`);
      }
    }

    // 3. Add foreign key constraints
    try {
      await sql.query(`
        ALTER TABLE "organizations" 
        ADD CONSTRAINT "organizations_owner_id_users_id_fk" 
        FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE cascade;
      `);
      console.log('Foreign key constraint on organizations.owner_id added.');
    } catch (e) {
      console.log('Foreign key constraint on organizations.owner_id may already exist or error:', e.message);
    }

    try {
      await sql.query(`
        ALTER TABLE "users" 
        ADD CONSTRAINT "users_organization_id_organizations_id_fk" 
        FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE set null;
      `);
      console.log('Foreign key constraint on users.organization_id added.');
    } catch (e) {
      console.log('Foreign key constraint on users.organization_id may already exist or error:', e.message);
    }

    console.log('Database migration completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
  }
  process.exit(0);
}

migrate();
