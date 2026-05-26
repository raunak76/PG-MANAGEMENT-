import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { broadcasts } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { desc } from 'drizzle-orm';

import { getDbUser } from '@/lib/auth';
import { getUserSubscription } from '@/lib/db/subscription-helper';

// GET: Fetch all broadcasts for admin (active & inactive)
export async function GET() {
  try {
    await requireAdmin();
    const user = await getDbUser();
    if (user) {
      const sub = await getUserSubscription(user.id);
      if (sub && sub.planId === 'starter') {
        return NextResponse.json({ error: 'PLAN_LOCKED' }, { status: 403 });
      }
    }

    const allBroadcasts = await db.query.broadcasts.findMany({
      orderBy: [desc(broadcasts.createdAt)],
    });
    return NextResponse.json(allBroadcasts);
  } catch (err: any) {
    console.error('Failed to get broadcasts:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// POST: Create a new broadcast message
export async function POST(req: Request) {
  try {
    await requireAdmin();
    const user = await getDbUser();
    if (user) {
      const sub = await getUserSubscription(user.id);
      if (sub && sub.planId === 'starter') {
        return NextResponse.json({ error: 'Upgrade to Pro/Premium plan to create announcements' }, { status: 403 });
      }
    }

    const body = await req.json();
    const { title, message, priority, expiresAt, isActive, fineAmount } = body;

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 });
    }

    const [newBroadcast] = await db
      .insert(broadcasts)
      .values({
        title,
        message,
        priority: priority || 'normal',
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: isActive !== undefined ? isActive : true,
        createdBy: 'admin',
        fineAmount: Number(fineAmount) || 0,
      })
      .returning();

    return NextResponse.json(newBroadcast);
  } catch (err: any) {
    console.error('Failed to create broadcast:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
