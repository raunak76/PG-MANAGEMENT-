import { db } from '@/lib/db';
import { payments } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { generateReceiptNumber } from '@/lib/utils';
import { getAdminContext } from '@/lib/auth';

// PATCH /api/admin/payments/[id] — mark as paid, change status
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const { status, notes, adminNote } = body;

  const updateData: Record<string, unknown> = { status, updatedAt: new Date() };
  if (status === 'paid' || status === 'approved') {
    updateData.paidDate = new Date();
    updateData.receiptNumber = generateReceiptNumber();
  }
  if (notes !== undefined) updateData.notes = notes;
  if (adminNote !== undefined) updateData.adminNote = adminNote;

  const [updated] = await db
    .update(payments)
    .set(updateData)
    .where(eq(payments.id, id))
    .returning();

  return NextResponse.json({ payment: updated });
}
