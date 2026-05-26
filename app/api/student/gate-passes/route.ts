import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { gatePasses, students, users } from '@/lib/db/schema';
import { getStudentUser } from '@/lib/auth';
import { getStudentSubscription, isSubscriptionActive } from '@/lib/db/subscription-helper';
import { eq, desc } from 'drizzle-orm';

// Helper to check if the PG admin has a premium/pro plan
async function checkAdminPremiumStatus(studentId: string) {
  try {
    const sub = await getStudentSubscription(studentId);
    if (!sub || !isSubscriptionActive(sub)) {
      console.log("[Gate Pass Guard] Subscription not active or missing for studentId:", studentId);
      return false;
    }
    // Grant access to both premium and pro plans
    const hasAccess = sub.planId === 'premium' || sub.planId === 'pro';
    console.log(`[Gate Pass Guard] Student ${studentId} tenant plan is ${sub.planId}. Access: ${hasAccess}`);
    return hasAccess;
  } catch (error) {
    console.error('Error checking admin subscription status:', error);
    return false;
  }
}

export async function GET() {
  try {
    // 1. Auth check
    const sessionStudent = await getStudentUser();
    if (!sessionStudent) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Subscription check (Landlord must have Premium/Pro Plan)
    const isPremium = await checkAdminPremiumStatus(sessionStudent.id);
    if (!isPremium) {
      return NextResponse.json({ isLocked: true, error: 'PLAN_LOCKED' }, { status: 403 });
    }

    // 3. Fetch student's passes
    const studentPasses = await db.query.gatePasses.findMany({
      where: eq(gatePasses.studentId, sessionStudent.id),
      orderBy: [desc(gatePasses.createdAt)]
    });

    const formatted = studentPasses.map(p => ({
      id: p.id,
      type: p.type,
      reason: p.reason,
      leaveTime: p.leaveTime.toISOString(),
      returnTime: p.returnTime.toISOString(),
      status: p.status,
      adminNote: p.adminNote || '',
      createdAt: p.createdAt.toISOString()
    }));

    return NextResponse.json({ 
      isLocked: false, 
      studentName: sessionStudent.name, 
      studentId: sessionStudent.studentId, 
      passes: formatted 
    });

  } catch (err: any) {
    console.error('Student Gate Pass GET Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    // 1. Auth check
    const sessionStudent = await getStudentUser();
    if (!sessionStudent) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Subscription check
    const isPremium = await checkAdminPremiumStatus(sessionStudent.id);
    if (!isPremium) {
      return NextResponse.json({ error: 'LANDLORD_PLAN_LOCKED' }, { status: 403 });
    }

    // Verify student exists
    const [student] = await db.select().from(students).where(eq(students.id, sessionStudent.id));
    if (!student) {
      return NextResponse.json({ error: 'Student record not found' }, { status: 404 });
    }

    // 3. Parse parameters
    const body = await req.json();
    const { type, reason, leaveTime, returnTime } = body;

    if (!type || !reason || !leaveTime || !returnTime) {
      return NextResponse.json({ error: 'All fields (Pass Type, Reason, Leave Date, Return Date) are required' }, { status: 400 });
    }

    // 4. Insert gate pass request
    const [newPass] = await db.insert(gatePasses).values({
      studentId: student.id,
      type,
      reason,
      leaveTime: new Date(leaveTime),
      returnTime: new Date(returnTime),
      status: 'pending'
    }).returning();

    return NextResponse.json({
      success: true,
      message: 'Gate pass request submitted successfully for warden verification.',
      pass: {
        ...newPass,
        leaveTime: newPass.leaveTime.toISOString(),
        returnTime: newPass.returnTime.toISOString(),
        createdAt: newPass.createdAt.toISOString()
      }
    }, { status: 201 });

  } catch (err: any) {
    console.error('Student Gate Pass POST Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    // 1. Auth check
    const sessionStudent = await getStudentUser();
    if (!sessionStudent) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse pass ID
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Gate Pass ID is required' }, { status: 400 });
    }

    // 3. Find and verify ownership + pending status
    const pass = await db.query.gatePasses.findFirst({
      where: eq(gatePasses.id, id)
    });

    if (!pass) {
      return NextResponse.json({ error: 'Gate pass not found' }, { status: 404 });
    }

    if (pass.studentId !== sessionStudent.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (pass.status !== 'pending') {
      return NextResponse.json({ error: 'Only pending requests can be cancelled' }, { status: 400 });
    }

    // 4. Delete the gate pass
    await db.delete(gatePasses).where(eq(gatePasses.id, id));

    return NextResponse.json({
      success: true,
      message: 'Gate pass request cancelled successfully.'
    });

  } catch (err: any) {
    console.error('Student Gate Pass DELETE Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

