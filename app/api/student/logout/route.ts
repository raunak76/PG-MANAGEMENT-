import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  const cookieStore = await cookies();
  cookieStore.delete('student_session');
  return NextResponse.redirect(new URL('/student-login', req.url));
}
