import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { visitors } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await params;
    const body = await req.json();
    const { status } = body;

    if (!status || (status !== 'approved' && status !== 'rejected')) {
      return NextResponse.json({ error: 'Status must be approved or rejected' }, { status: 400 });
    }

    const [updatedVisitor] = await db
      .update(visitors)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(visitors.id, id))
      .returning();

    if (!updatedVisitor) {
      return NextResponse.json({ error: 'Visitor request not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, visitor: updatedVisitor });
  } catch (error: any) {
    console.error('Failed to update visitor status:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
