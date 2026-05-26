import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { staff } from '@/lib/db/schema';
import { requireAdmin, getDbUser } from '@/lib/auth';
import { getUserSubscription } from '@/lib/db/subscription-helper';
import { eq } from 'drizzle-orm';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Auth check
    await requireAdmin();
    const user = await getDbUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Gating: Premium Plan Only
    const sub = await getUserSubscription(user.id);
    if (!sub || sub.planId !== 'premium') {
      return NextResponse.json({ error: 'PLAN_LOCKED' }, { status: 403 });
    }

    const resolvedParams = await params;
    const { id } = resolvedParams;
    if (!id) {
      return NextResponse.json({ error: 'Staff ID is required' }, { status: 400 });
    }

    // 3. Delete staff member
    await db.delete(staff).where(eq(staff.id, id));

    return NextResponse.json({
      success: true,
      message: 'Staff member revoked and sub-account deleted successfully.'
    });

  } catch (err: any) {
    console.error('Staff API DELETE Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
