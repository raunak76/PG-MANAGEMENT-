import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, payments } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generateReceiptNumber } from '@/lib/utils';

async function requireAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  return user?.role === 'admin' ? user : null;
}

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
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const allPayments = await db.query.payments.findMany({
    orderBy: (p, { desc }) => [desc(p.createdAt)],
    with: { student: true, room: true },
  });

  return NextResponse.json({ payments: allPayments });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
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
