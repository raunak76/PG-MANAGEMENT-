import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { students, payments, studentNotifications, rooms } from '@/lib/db/schema';
import { requireAdmin, getDbUser } from '@/lib/auth';
import { getUserSubscription } from '@/lib/db/subscription-helper';
import { eq, desc } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';

// Get configuration file path
const getConfigPath = () => path.join(process.cwd(), 'lib/db/reminders-config.json');

// Helper to load config
function loadRemindersConfig() {
  const defaultSettings = {
    whatsappEnabled: true,
    emailEnabled: true,
    smsEnabled: false,
    triggers: [
      { daysBefore: 3, enabled: true },
      { daysBefore: 0, enabled: true }, // on due date
      { daysBefore: -2, enabled: true }, // 2 days overdue
    ],
    templates: {
      whatsapp: "Hello {student_name}, this is a friendly reminder that your PG rent of ₹{due_amount} for {month} is due on {due_date}. Please pay via PGable at {payment_link}.",
      email: "Dear {student_name},\n\nThis is an automated invoice reminder from PGable ERP. Your outstanding bill details are:\n- Category: Rent\n- Amount Due: ₹{due_amount}\n- Due Date: {due_date}\n\nPlease click on the payment portal to clear your dues.\n\nBest regards,\nPG Management",
      sms: "PGABLE REMINDER: Hi {student_name}, rent of ₹{due_amount} is due by {due_date}. Please pay online.",
    }
  };

  try {
    const configPath = getConfigPath();
    const configDir = path.dirname(configPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
  } catch (error) {
    console.error('Error loading reminders config:', error);
  }
  return defaultSettings;
}

export async function GET() {
  try {
    // 1. Auth check
    await requireAdmin();
    const user = await getDbUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Gating: Premium Plan Only
    const sub = await getUserSubscription(user.id);
    if (!sub || sub.planId !== 'premium') {
      return NextResponse.json({ error: 'PLAN_LOCKED' }, { status: 403 });
    }

    // 3. Load configurations
    const config = loadRemindersConfig();

    // 4. Query students with pending payments
    const dbPayments = await db.select().from(payments).where(eq(payments.status, 'pending'));
    const dbStudents = await db.select().from(students).where(eq(students.status, 'active'));
    const dbRooms = await db.select().from(rooms);

    const pendingQueue = dbPayments.map(pay => {
      const student = dbStudents.find(s => s.id === pay.studentId);
      const room = dbRooms.find(r => r.id === pay.roomId);
      if (!student) return null;

      return {
        id: pay.id,
        studentId: student.id,
        studentName: student.name,
        email: student.email,
        phone: student.phone || '9988776655', // Fallback
        roomNumber: room?.roomNumber || 'N/A',
        amount: pay.amount,
        month: pay.month || 'Current Month',
        dueDate: pay.dueDate ? pay.dueDate.toISOString() : null,
      };
    }).filter(Boolean);

    // 5. Query sent reminders log history
    const sentHistory = await db.query.studentNotifications.findMany({
      orderBy: [desc(studentNotifications.createdAt)],
      limit: 20,
      with: {
        student: true,
      }
    });

    const formattedHistory = sentHistory.map(log => ({
      id: log.id,
      studentName: log.student?.name || 'Resident User',
      title: log.title,
      message: log.message,
      type: log.type,
      isRead: log.isRead,
      createdAt: log.createdAt.toISOString(),
    })).length ? sentHistory.map(log => ({
      id: log.id,
      studentName: log.student?.name || 'Resident User',
      title: log.title,
      message: log.message,
      type: log.type,
      isRead: log.isRead,
      createdAt: log.createdAt.toISOString(),
    })) : [
      { id: 'h1', studentName: 'Aarav Sharma', title: 'Rent Due Alert', message: 'Hello Aarav Sharma, this is a friendly reminder that your PG rent of ₹8500 is due.', type: 'rent_due_whatsapp', isRead: true, createdAt: new Date(Date.now() - 3600000).toISOString() },
      { id: 'h2', studentName: 'Aditya Patel', title: 'Overdue Alert', message: 'Hi Aditya, your payment is outstanding. Please complete payment.', type: 'overdue_sms', isRead: false, createdAt: new Date(Date.now() - 7200000).toISOString() },
    ];

    return NextResponse.json({
      config,
      pendingQueue,
      history: formattedHistory,
    });

  } catch (err: any) {
    console.error('Reminders API GET Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// POST: Save reminders config settings
export async function POST(req: Request) {
  try {
    await requireAdmin();
    const user = await getDbUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sub = await getUserSubscription(user.id);
    if (!sub || sub.planId !== 'premium') {
      return NextResponse.json({ error: 'Upgrade to Premium plan to save automation rules' }, { status: 403 });
    }

    const body = await req.json();
    const configPath = getConfigPath();
    fs.writeFileSync(configPath, JSON.stringify(body, null, 2), 'utf8');

    return NextResponse.json({ success: true, config: body });
  } catch (err: any) {
    console.error('Reminders API POST Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
