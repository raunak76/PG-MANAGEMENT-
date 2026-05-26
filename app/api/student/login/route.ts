import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { students } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import * as jose from 'jose';
import { cookies } from 'next/headers';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'super-secret-jwt-key');

export async function POST(req: Request) {
  try {
    const { studentId, password } = await req.json();

    if (!studentId || !password) {
      return NextResponse.json({ error: 'Missing credentials' }, { status: 400 });
    }

    const student = await db.query.students.findFirst({
      where: eq(students.studentId, studentId),
    });

    if (!student || !student.passwordHash) {
      return NextResponse.json({ error: 'Invalid Student ID or Password' }, { status: 401 });
    }

    if (student.status === 'inactive' || student.status === 'removed') {
      return NextResponse.json({ error: 'Your PG access has been deactivated. Contact Admin.' }, { status: 403 });
    }

    const isValid = await bcrypt.compare(password, student.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid Student ID or Password' }, { status: 401 });
    }

    const token = await new jose.SignJWT({ id: student.id, studentId: student.studentId })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(JWT_SECRET);

    const cookieStore = await cookies();
    cookieStore.set('student_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
