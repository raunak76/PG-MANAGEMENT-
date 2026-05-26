import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { visitors } from '@/lib/db/schema';
import { getStudentUser } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const student = await getStudentUser();
    if (!student) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { visitorName, phone, relation, entryTime, exitTime } = body;

    if (!visitorName || !phone || !relation || !entryTime || !exitTime) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const [newVisitor] = await db.insert(visitors).values({
      studentId: student.id,
      visitorName,
      phone,
      relation,
      entryTime: new Date(entryTime),
      exitTime: new Date(exitTime),
      status: 'pending',
    }).returning();

    return NextResponse.json({ success: true, visitor: newVisitor });
  } catch (error: any) {
    console.error('Failed to create visitor request:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
