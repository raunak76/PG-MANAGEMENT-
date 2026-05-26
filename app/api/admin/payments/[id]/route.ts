import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, payments } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { generateReceiptNumber } from '@/lib/utils';

async function requireAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  return user?.role === 'admin' ? user : null;
}

// PATCH /api/admin/payments/[id] — mark as paid, change status
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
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
