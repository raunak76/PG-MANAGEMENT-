import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { broadcasts } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { eq } from 'drizzle-orm';

// PATCH: Update an existing broadcast message
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const { title, message, priority, expiresAt, isActive, fineAmount } = body;

    const [updatedBroadcast] = await db
      .update(broadcasts)
      .set({
        title,
        message,
        priority,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive,
        fineAmount: fineAmount !== undefined ? Number(fineAmount) : undefined,
        updatedAt: new Date(),
      })
      .where(eq(broadcasts.id, id))
      .returning();

    if (!updatedBroadcast) {
      return NextResponse.json({ error: 'Broadcast not found' }, { status: 404 });
    }

    return NextResponse.json(updatedBroadcast);
  } catch (err: any) {
    console.error('Failed to update broadcast:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// DELETE: Delete a broadcast message
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;

    const [deletedBroadcast] = await db
      .delete(broadcasts)
      .where(eq(broadcasts.id, id))
      .returning();

    if (!deletedBroadcast) {
      return NextResponse.json({ error: 'Broadcast not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Failed to delete broadcast:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
