import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, invoices } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { processVerifiedPayment } from '@/lib/db/subscription-helper';
import crypto from 'crypto';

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
    const { invoiceId, isManual, razorpayPaymentId, razorpayOrderId, razorpaySignature, utrNumber } = await req.json();
    if (!invoiceId) {
      return NextResponse.json({ error: 'Invoice ID is required' }, { status: 400 });
    }

    if (isManual) {
      if (!utrNumber || utrNumber.trim().length < 6) {
        return NextResponse.json({ error: 'Valid Transaction ID or UTR number is required for manual verification' }, { status: 400 });
      }

      // Manual verification flow: Move invoice to 'processing' (awaiting admin approval)
      await db.update(invoices).set({
        status: 'processing',
        paymentId: utrNumber
      }).where(eq(invoices.id, invoiceId));

      return NextResponse.json({ success: true, status: 'processing', message: 'Awaiting Admin Verification' });
    } else {
      // Online simulated Razorpay payment flow: verify signature
      if (!razorpayPaymentId || !razorpayOrderId || !razorpaySignature) {
        await db.update(invoices).set({ status: 'failed' }).where(eq(invoices.id, invoiceId));
        return NextResponse.json({ error: 'Missing online payment signatures', status: 'failed' }, { status: 400 });
      }

      const secret = process.env.RAZORPAY_KEY_SECRET;
      let isValid = false;

      if (secret) {
        // Perform standard cryptographic validation
        const hmac = crypto.createHmac('sha256', secret);
        hmac.update(`${razorpayOrderId}|${razorpayPaymentId}`);
        const generatedSignature = hmac.digest('hex');
        isValid = generatedSignature === razorpaySignature;
      } else {
        // Sandbox environment fallback validation
        const isHex64 = /^[a-f0-9]{64}$/i.test(razorpaySignature);
        isValid = razorpaySignature === 'simulated_signature_success' || isHex64;
      }

      if (!isValid) {
        // Mark invoice as failed if verification failed
        await db.update(invoices).set({ status: 'failed' }).where(eq(invoices.id, invoiceId));
        return NextResponse.json({ error: 'Payment signature validation failed.', status: 'failed' }, { status: 400 });
      }

      // Activation only on verified success
      const result = await processVerifiedPayment(invoiceId, razorpayPaymentId);
      return NextResponse.json({ ...result, status: 'paid', message: 'Payment Successful' });
    }
  } catch (err: any) {
    console.error('Error verifying payment:', err);
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 });
  }
}
