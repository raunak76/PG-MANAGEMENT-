import { db } from '@/lib/db';
import { payments } from '@/lib/db/schema';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generateReceiptNumber } from '@/lib/utils';
import { getAdminContext } from '@/lib/auth';

const paymentSchema = z.object({
  studentId: z.string().uuid(),
  roomId: z.string().uuid().optional(),
  amount: z.number().int().min(0),
  type: z.enum(['rent', 'mess', 'deposit', 'other']),
  status: z.enum(['paid', 'pending', 'overdue']).optional(),
  dueDate: z.string().transform(s => new Date(s)),
  notes: z.string().optional(),
});

export async function GET() {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const allPayments = await db.query.payments.findMany({
    orderBy: (p, { desc }) => [desc(p.createdAt)],
    with: { student: true, room: true },
  });

  return NextResponse.json({ payments: allPayments });
}

export async function POST(req: Request) {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  const parsed = paymentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid data', details: parsed.error.flatten() }, { status: 400 });

  const receiptNumber = generateReceiptNumber();
  const paidDate = parsed.data.status === 'paid' ? new Date() : null;

  const [newPayment] = await db.insert(payments).values({
    ...parsed.data,
    receiptNumber,
    paidDate,
  }).returning();

  return NextResponse.json({ payment: newPayment }, { status: 201 });
}
