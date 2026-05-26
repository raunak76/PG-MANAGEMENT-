const { createClerkClient } = require('@clerk/nextjs/server');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(process.cwd());

async function run() {
  try {
    console.log('Publishable Key:', process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
    console.log('Secret Key exists:', !!process.env.CLERK_SECRET_KEY);
    const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
    console.log('Clerk client initialized:', !!clerk);
    // List first 5 users to check connection
    const users = await clerk.users.getUserList({ limit: 5 });
    console.log('Fetched users count:', users.data.length);
    for (const u of users.data) {
      console.log(`User: ${u.id}, Email: ${u.emailAddresses[0]?.emailAddress}, Metadata:`, u.publicMetadata);
    }
  } catch (err) {
    console.error('Clerk test failed:', err);
  }
  process.exit(0);
}

run();
