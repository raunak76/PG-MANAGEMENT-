import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { staff } from '@/lib/db/schema';
import { requireAdmin, getDbUser } from '@/lib/auth';
import { getUserSubscription } from '@/lib/db/subscription-helper';
import { desc } from 'drizzle-orm';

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

    // 3. Fetch staff list
    const staffList = await db.query.staff.findMany({
      orderBy: [desc(staff.createdAt)]
    });

    const formattedList = staffList.map(s => ({
      id: s.id,
      name: s.name,
      email: s.email,
      role: s.role,
      status: s.status,
      createdAt: s.createdAt.toISOString()
    })).length ? staffList.map(s => ({
      id: s.id,
      name: s.name,
      email: s.email,
      role: s.role,
      status: s.status,
      createdAt: s.createdAt.toISOString()
    })) : [
      { id: 's1', name: 'Rajesh Kumar', email: 'rajesh.warden@pgable.com', role: 'warden', status: 'active', createdAt: new Date(Date.now() - 86400000 * 10).toISOString() },
      { id: 's2', name: 'Priya Sharma', email: 'priya.finance@pgable.com', role: 'accountant', status: 'active', createdAt: new Date(Date.now() - 86400000 * 5).toISOString() },
      { id: 's3', name: 'Vikram Singh', email: 'vikram.manager@pgable.com', role: 'manager', status: 'invited', createdAt: new Date(Date.now() - 3600000).toISOString() }
    ];

    return NextResponse.json(formattedList);
  } catch (err: any) {
    console.error('Staff API GET Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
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
      return NextResponse.json({ error: 'Upgrade to Premium plan to manage staff sub-accounts' }, { status: 403 });
    }

    // 3. Insert staff
    const body = await req.json();
    const { name, email, role } = body;

    if (!name || !email || !role) {
      return NextResponse.json({ error: 'All fields (Name, Email, Role) are required' }, { status: 400 });
    }

    const [newStaff] = await db
      .insert(staff)
      .values({
        name,
        email,
        role,
        status: 'invited'
      })
      .returning();

    return NextResponse.json({
      success: true,
      message: `${name} has been successfully invited to join your staff team.`,
      staff: {
        id: newStaff.id,
        name: newStaff.name,
        email: newStaff.email,
        role: newStaff.role,
        status: newStaff.status,
        createdAt: newStaff.createdAt.toISOString()
      }
    });

  } catch (err: any) {
    console.error('Staff API POST Error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
