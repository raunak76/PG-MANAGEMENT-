import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { studentNotifications, students } from '@/lib/db/schema';
import { requireAdmin, getDbUser } from '@/lib/auth';
import { getUserSubscription } from '@/lib/db/subscription-helper';
import { eq } from 'drizzle-orm';

export async function POST(req: Request) {
  try {
    // 1. Auth check
    await requireAdmin();
    const user = await getDbUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Premium Plan Enforcer
    const sub = await getUserSubscription(user.id);
    if (!sub || sub.planId !== 'premium') {
      return NextResponse.json({ error: 'PLAN_LOCKED' }, { status: 403 });
    }

    // 3. Request parameters
    const body = await req.json();
    const { studentId, paymentId, title, message, channel } = body;

    if (!studentId || !title || !message || !channel) {
      return NextResponse.json({ error: 'Missing required dispatch parameters' }, { status: 400 });
    }

    // Verify student exists
    const [studentObj] = await db.select().from(students).where(eq(students.id, studentId));
    if (!studentObj) {
      return NextResponse.json({ error: 'Student not found in database records' }, { status: 404 });
    }

    // 4. Log to studentNotifications DB table
    const [notification] = await db.insert(studentNotifications).values({
      studentId,
      title,
      message,
      type: `reminder_${channel}`,
      isRead: false,
    }).returning();

    // 5. Mock gateway API dispatches
    // In production, trigger WhatsApp / Sendgrid / Twilio SDKs
    console.log(`[Reminders Gateway] Dispatched automated notice to student: ${studentObj.name}`);
    console.log(`Channel: ${channel.toUpperCase()} | Message: "${message}"`);

    return NextResponse.json({
      success: true,
      message: `Reminder successfully dispatched to ${studentObj.name} via ${channel.toUpperCase()}.`,
      log: {
        id: notification.id,
        studentName: studentObj.name,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        isRead: notification.isRead,
        createdAt: notification.createdAt.toISOString(),
      }
    });

  } catch (err: any) {
    console.error('Trigger reminder error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
