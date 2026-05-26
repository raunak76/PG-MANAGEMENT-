import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  const cookieStore = await cookies();
  cookieStore.delete('admin_token');
  return NextResponse.redirect(new URL('/sign-in', req.url));
}
