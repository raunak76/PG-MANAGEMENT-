import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { WebhookEvent } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error('Missing CLERK_WEBHOOK_SECRET');
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
  }

  // Verify webhook signature
  const headerPayload = await headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return NextResponse.json({ error: 'Missing svix headers' }, { status: 400 });
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: WebhookEvent;

  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error('Webhook verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const { type, data } = evt;

  if (type === 'user.created') {
    const { id, email_addresses, first_name, last_name, image_url } = data;
    const email = email_addresses[0]?.email_address ?? '';
    const name = [first_name, last_name].filter(Boolean).join(' ') || 'Unknown User';

    try {
      // Check if user already exists
      const existing = await db.query.users.findFirst({ where: eq(users.id, id) });

      if (!existing) {
        // Default role is 'student' — admin is set manually
        await db.insert(users).values({
          id,
          email,
          name,
          role: 'student',
          avatarUrl: image_url ?? null,
        });
        console.log(`✅ User synced to DB: ${email} (student)`);
      }
    } catch (err) {
      console.error('DB insert error:', err);
      return NextResponse.json({ error: 'DB error' }, { status: 500 });
    }
  }

  if (type === 'user.updated') {
    const { id, email_addresses, first_name, last_name, image_url } = data;
    const email = email_addresses[0]?.email_address ?? '';
    const name = [first_name, last_name].filter(Boolean).join(' ') || 'Unknown User';

    try {
      await db
        .update(users)
        .set({ email, name, avatarUrl: image_url ?? null, updatedAt: new Date() })
        .where(eq(users.id, id));
    } catch (err) {
      console.error('DB update error:', err);
    }
  }

  if (type === 'user.deleted') {
    const { id } = data;
    if (id) {
      try {
        await db.delete(users).where(eq(users.id, id));
        console.log(`🗑️ User deleted from DB: ${id}`);
      } catch (err) {
        console.error('DB delete error:', err);
      }
    }
  }

  return NextResponse.json({ success: true });
}
