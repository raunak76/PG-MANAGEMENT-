import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { students, rooms, payments } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const body = await req.json();
    const { amount, month, splitType } = body;

    if (!amount || !month || !splitType) {
      return NextResponse.json({ error: 'Amount, month, and splitType are required' }, { status: 400 });
    }

    const billAmount = Number(amount);
    if (isNaN(billAmount) || billAmount <= 0) {
      return NextResponse.json({ error: 'Invalid amount value' }, { status: 400 });
    }

    // Fetch active students
    const activeStudents = await db.query.students.findMany({
      where: eq(students.status, 'active'),
      with: { room: true },
    });

    if (activeStudents.length === 0) {
      return NextResponse.json({ error: 'No active students found to split the bill' }, { status: 400 });
    }

    const createdPayments = [];

    if (splitType === 'student') {
      const splitAmount = Math.round(billAmount / activeStudents.length);
      for (const student of activeStudents) {
        const [payment] = await db.insert(payments).values({
          studentId: student.id,
          roomId: student.roomId,
          amount: splitAmount,
          type: 'other',
          status: 'pending',
          month: month,
          notes: `Electricity Bill - ${month}`,
          dueDate: new Date(new Date().getFullYear(), new Date().getMonth(), 15), // due by 15th
        }).returning();
        createdPayments.push(payment);
      }
    } else if (splitType === 'room') {
      // Find distinct occupied rooms
      const occupiedRoomIds = Array.from(new Set(activeStudents.map(s => s.roomId).filter(Boolean)));
      if (occupiedRoomIds.length === 0) {
        return NextResponse.json({ error: 'No occupied rooms found to split the bill' }, { status: 400 });
      }

      const roomShare = billAmount / occupiedRoomIds.length;

      for (const roomId of occupiedRoomIds) {
        const roomStudents = activeStudents.filter(s => s.roomId === roomId);
        if (roomStudents.length === 0) continue;

        const studentShare = Math.round(roomShare / roomStudents.length);

        for (const student of roomStudents) {
          const [payment] = await db.insert(payments).values({
            studentId: student.id,
            roomId: student.roomId,
            amount: studentShare,
            type: 'other',
            status: 'pending',
            month: month,
            notes: `Electricity Bill - ${month} (Room split)`,
            dueDate: new Date(new Date().getFullYear(), new Date().getMonth(), 15),
          }).returning();
          createdPayments.push(payment);
        }
      }
    } else {
      return NextResponse.json({ error: 'Invalid splitType. Must be room or student' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Successfully split ₹${billAmount} electricity bill among residents.`,
      paymentsCreatedCount: createdPayments.length,
    });
  } catch (error: any) {
    console.error('Failed to split electricity bill:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
