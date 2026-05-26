import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, invoices, paymentRequests, transactionProofs, subscriptions } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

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
    const { invoiceId, utrNumber, screenshotUrl, planId } = await req.json();
    if (!invoiceId || !utrNumber) {
      return NextResponse.json({ error: 'Invoice ID and UTR Number are required' }, { status: 400 });
    }

    // 1. Fetch invoice
    const invoice = await db.query.invoices.findFirst({ where: eq(invoices.id, invoiceId) });
    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    // 2. Insert into payment_requests
    const [newRequest] = await db.insert(paymentRequests).values({
      userId: admin.id,
      subscriptionId: invoice.subscriptionId,
      planId: planId || invoice.targetPlanId || 'starter',
      amount: invoice.amount,
      paymentMethod: 'UPI',
      utrNumber: utrNumber,
      screenshotUrl: screenshotUrl || null,
      status: 'pending',
    }).returning();

    // 3. Insert transaction proof if file exists
    if (screenshotUrl) {
      const ext = screenshotUrl.split('.').pop()?.toLowerCase() || 'png';
      const fileType = ext === 'pdf' ? 'pdf' : ['jpg', 'jpeg'].includes(ext) ? 'jpg' : 'png';
      await db.insert(transactionProofs).values({
        paymentRequestId: newRequest.id,
        fileUrl: screenshotUrl,
        fileType,
      });
    }

    // 4. Update invoice to 'processing'
    await db.update(invoices).set({
      status: 'processing',
      paymentId: utrNumber
    }).where(eq(invoices.id, invoiceId));

    // 5. Update subscription to 'pending'
    await db.update(subscriptions).set({
      status: 'pending',
      updatedAt: new Date()
    }).where(eq(subscriptions.id, invoice.subscriptionId));

    return NextResponse.json({ success: true, message: 'Payment Request Submitted Successfully' });
  } catch (err: any) {
    console.error('Error submitting payment request:', err);
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 });
  }
}
