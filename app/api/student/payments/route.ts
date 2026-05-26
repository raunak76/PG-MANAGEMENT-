import { NextResponse } from 'next/server';
import { requireStudent } from '@/lib/auth';
import { db } from '@/lib/db';
import { payments, students } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// POST /api/student/payments — Submit a new payment record
export async function POST(req: Request) {
  const sessionStudent = await requireStudent();
  if (!sessionStudent) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const student = await db.query.students.findFirst({
      where: eq(students.id, sessionStudent.id)
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const { amount, month, paymentMethod, utrNumber, screenshotUrl } = await req.json();

    if (!amount || !month || !paymentMethod || !utrNumber) {
      return NextResponse.json({ error: 'Missing required payment details' }, { status: 400 });
    }

    const amountInt = parseInt(amount, 10);
    if (isNaN(amountInt) || amountInt <= 0) {
      return NextResponse.json({ error: 'Invalid payment amount' }, { status: 400 });
    }

    // Create unique receipt number
    const receiptNumber = `RCP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const [newPayment] = await db
      .insert(payments)
      .values({
        studentId: student.id,
        roomId: student.roomId,
        amount: amountInt,
        type: 'rent',
        status: 'pending',
        month: month.trim(),
        paymentMethod: paymentMethod.trim(),
        utrNumber: utrNumber.trim(),
        screenshotUrl: screenshotUrl ? screenshotUrl.trim() : null,
        receiptNumber,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return NextResponse.json({ success: true, payment: newPayment });
  } catch (error) {
    console.error('Error submitting payment:', error);
    return NextResponse.json({ error: 'Failed to submit payment' }, { status: 500 });
  }
}
