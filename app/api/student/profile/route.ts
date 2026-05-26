import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { students } from '@/lib/db/schema';
import { getStudentUser } from '@/lib/auth';
import { eq } from 'drizzle-orm';

export async function PATCH(req: Request) {
  try {
    const student = await getStudentUser();
    if (!student) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { avatarUrl } = await req.json();
    if (!avatarUrl) {
      return NextResponse.json({ error: 'No avatarUrl provided' }, { status: 400 });
    }

    await db
      .update(students)
      .set({ avatarUrl })
      .where(eq(students.id, student.id));

    return NextResponse.json({ success: true, message: 'Profile photo updated successfully!' });
  } catch (error: any) {
    console.error('Failed to update student profile:', error);
    return NextResponse.json({ error: error.message || 'Failed to update profile' }, { status: 500 });
  }
}
