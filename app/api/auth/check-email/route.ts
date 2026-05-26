import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json(
        { error: 'Email parameter is required' },
        { status: 400 }
      );
    }

    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, email.toLowerCase()),
    });

    return NextResponse.json(
      {
        available: !existingUser,
        message: existingUser ? 'Email already registered' : 'Email is available',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Email check error:', error);
    return NextResponse.json(
      { error: 'An error occurred checking email availability' },
      { status: 500 }
    );
  }
}
