import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { createPendingRenewalInvoice } from '@/lib/db/subscription-helper';

async function requireAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  return user?.role === 'admin' ? user : null;
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { paymentMethod } = await req.json().catch(() => ({ paymentMethod: 'UPI' }));
    const result = await createPendingRenewalInvoice(admin.id, paymentMethod || 'UPI');
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Error in subscription renewal:', err);
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 });
  }
}
