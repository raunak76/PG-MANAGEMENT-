import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { broadcasts, broadcastReads, payments } from '@/lib/db/schema';
import { requireStudent } from '@/lib/auth';
import { eq, and, desc, or, gte, isNull } from 'drizzle-orm';

// GET: Fetch all active/unexpired broadcasts for student with read/unread tracking
export async function GET() {
  try {
    const student = await requireStudent();
    
    // Fetch all active broadcasts that are not expired
    const now = new Date();
    const activeBroadcasts = await db.query.broadcasts.findMany({
      where: and(
        eq(broadcasts.isActive, true),
        or(
          isNull(broadcasts.expiresAt),
          gte(broadcasts.expiresAt, now)
        )
      ),
      orderBy: [desc(broadcasts.createdAt)],
    });

    // Fetch the read logs for this student
    const readLogs = await db.query.broadcastReads.findMany({
      where: eq(broadcastReads.studentId, student.id),
    });

    const readBroadcastIds = new Set(readLogs.map(log => log.broadcastId));

    // Combine them
    const results = activeBroadcasts.map(b => ({
      ...b,
      isRead: readBroadcastIds.has(b.id),
    }));

    return NextResponse.json(results);
  } catch (err: any) {
    console.error('Failed to get student broadcasts:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// POST: Mark a broadcast as read
export async function POST(req: Request) {
  try {
    const student = await requireStudent();
    const { broadcastId } = await req.json();

    if (!broadcastId) {
      return NextResponse.json({ error: 'Broadcast ID is required' }, { status: 400 });
    }

    // Check if already read
    const existing = await db.query.broadcastReads.findFirst({
      where: and(
        eq(broadcastReads.studentId, student.id),
        eq(broadcastReads.broadcastId, broadcastId)
      ),
    });

    if (!existing) {
      // Find the broadcast to check if there is a fine amount
      const broadcast = await db.query.broadcasts.findFirst({
        where: eq(broadcasts.id, broadcastId),
      });

      if (!broadcast) {
        return NextResponse.json({ error: 'Broadcast not found' }, { status: 404 });
      }

      await db.insert(broadcastReads).values({
        studentId: student.id,
        broadcastId,
      });

      // If a student clicks this after the deadline or if it has a fine, add to pending payments
      const isPastDeadline = broadcast.expiresAt ? new Date() > new Date(broadcast.expiresAt) : false;
      const chargeFine = (broadcast.fineAmount > 0) || (isPastDeadline && broadcast.fineAmount > 0);

      if (chargeFine && broadcast.fineAmount > 0) {
        const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
        await db.insert(payments).values({
          studentId: student.id,
          roomId: student.roomId,
          amount: broadcast.fineAmount,
          type: 'other',
          status: 'pending',
          month: currentMonth,
          notes: `Fine: ${broadcast.title}${isPastDeadline ? ' (Late Acknowledgment)' : ''}`,
          dueDate: new Date(),
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Failed to mark broadcast as read:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
