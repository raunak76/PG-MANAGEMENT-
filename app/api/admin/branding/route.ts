import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { requireAdmin, getDbUser } from '@/lib/auth';
import { getUserSubscription } from '@/lib/db/subscription-helper';
import { eq } from 'drizzle-orm';

export async function GET() {
  try {
    await requireAdmin();
    const user = await getDbUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Gating check
    const sub = await getUserSubscription(user.id);
    if (!sub || sub.planId !== 'premium') {
      return NextResponse.json({ error: 'PLAN_LOCKED' }, { status: 403 });
    }

    return NextResponse.json({
      pgName: user.pgName || '',
      pgLogoUrl: user.pgLogoUrl || '',
    });
  } catch (err: any) {
    console.error('Branding API GET Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const user = await getDbUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Gating check
    const sub = await getUserSubscription(user.id);
    if (!sub || sub.planId !== 'premium') {
      return NextResponse.json({ error: 'Upgrade to Premium plan to configure custom branding' }, { status: 403 });
    }

    const body = await req.json();
    const { pgName, pgLogoUrl } = body;

    // Update branding parameters on users table
    const [updatedUser] = await db
      .update(users)
      .set({
        pgName: pgName || null,
        pgLogoUrl: pgLogoUrl || null,
      })
      .where(eq(users.id, user.id))
      .returning();

    return NextResponse.json({
      success: true,
      message: 'Branding details saved successfully.',
      pgName: updatedUser.pgName || '',
      pgLogoUrl: updatedUser.pgLogoUrl || '',
    });
  } catch (err: any) {
    console.error('Branding API POST Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
