import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, invoices, paymentRequests } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { processVerifiedPayment, processRejectedPayment } from '@/lib/db/subscription-helper';
import { isSuperAdmin } from '@/lib/auth';

async function requireSuperAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (user?.role === 'admin' && isSuperAdmin(user.email)) {
    return user;
  }
  return null;
}

export async function POST(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { invoiceId, paymentRequestId, action, rejectionReason } = await req.json();
    if (!action) {
      return NextResponse.json({ error: 'Action is required' }, { status: 400 });
    }

    let targetInvoiceId = invoiceId;

    // Resolve invoiceId from paymentRequestId if not directly supplied
    if (paymentRequestId && !targetInvoiceId) {
      const pr = await db.query.paymentRequests.findFirst({
        where: eq(paymentRequests.id, paymentRequestId)
      });
      if (pr) {
        const inv = await db.query.invoices.findFirst({
          where: and(
            eq(invoices.subscriptionId, pr.subscriptionId),
            eq(invoices.status, 'processing')
          )
        });
        if (inv) {
          targetInvoiceId = inv.id;
        }
      }
    }

    if (!targetInvoiceId) {
      return NextResponse.json({ error: 'Could not resolve a valid invoice for this action' }, { status: 400 });
    }

    if (action === 'approve') {
      const invoice = await db.query.invoices.findFirst({ where: eq(invoices.id, targetInvoiceId) });
      if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
      
      const result = await processVerifiedPayment(targetInvoiceId, invoice.paymentId || `utr_approved_${Math.random().toString(36).substring(2, 10)}`);
      return NextResponse.json(result);
    } else if (action === 'reject') {
      const result = await processRejectedPayment(targetInvoiceId, rejectionReason);
      return NextResponse.json(result);
    } else {
      return NextResponse.json({ error: 'Invalid action. Must be approve or reject' }, { status: 400 });
    }
  } catch (err: any) {
    console.error('Error in Super Admin manual subscription verification:', err);
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 });
  }
}

export async function GET() {
  // Let super admins fetch all processing invoices to verify them
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const processingInvoices = await db.query.invoices.findMany({
      orderBy: (inv, { desc }) => [desc(inv.createdAt)],
      with: {
        user: true,
        subscription: {
          with: {
            plan: true
          }
        }
      }
    });

    return NextResponse.json(processingInvoices);
  } catch (err: any) {
    console.error('Error fetching invoices:', err);
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 });
  }
}
