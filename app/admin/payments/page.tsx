import { db } from '@/lib/db';
import { payments } from '@/lib/db/schema';
import AdminPaymentsManager from '@/components/admin/AdminPaymentsManager';
import fs from 'fs';
import path from 'path';
import { AlertCircle } from 'lucide-react';

import { getDbUser } from '@/lib/auth';
import { getUserSubscription } from '@/lib/db/subscription-helper';
import { SubscriptionLock } from '@/components/admin/SubscriptionLock';

export default async function AdminPaymentsPage() {
  const user = await getDbUser();
  let planId = 'free';

  if (user && user.role === 'admin') {
    const sub = await getUserSubscription(user.id);
    if (sub) {
      planId = sub.planId;
      if (sub.planId === 'starter') {
        return (
          <SubscriptionLock
            featureName="Payments Management"
            requiredPlan="Pro / Premium"
            description="Payments tracking, digital invoice collection, QR payment configurations, and automated receipt authorization require a Pro or Premium subscription."
          />
        );
      }
    }
  }

  let formattedPayments: any[] = [];
  let dbError: string | null = null;

  // Read UPI payment config
  let upiConfig = {
    upiId: 'pgable@upi',
    payeeName: 'PGable PG Management System',
    instructions: 'Scan the QR code using any UPI app (GPay, PhonePe, Paytm, etc.), verify the Payee Name, make the payment, and copy the 12-digit UTR / Transaction ID. Then fill in the details below and upload the payment screenshot.'
  };

  try {
    const configPath = path.join(process.cwd(), 'lib/db/payment-config.json');
    if (fs.existsSync(configPath)) {
      upiConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
  } catch (error) {
    console.error('Error loading UPI config inside admin payments page:', error);
  }

  try {
    const allPayments = await db.query.payments.findMany({
      orderBy: (p, { desc }) => [desc(p.createdAt)],
      with: {
        student: true,
        room: true,
      },
    });

    // Cast dates to ISOStrings for safe Next.js Client Component hydration
    formattedPayments = allPayments.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      dueDate: p.dueDate ? p.dueDate.toISOString() : null,
      paidDate: p.paidDate ? p.paidDate.toISOString() : null,
      student: p.student ? {
        name: p.student.name,
        email: p.student.email,
        studentId: p.student.studentId,
      } : null,
      room: p.room ? {
        roomNumber: p.room.roomNumber,
      } : null,
    }));
  } catch (error: any) {
    dbError = error.message || String(error);
    console.error('AdminPaymentsPage database query failed:', error);
  }

  return (
    <div className="p-4 md:p-8 max-w-[1200px] w-full mx-auto">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>Payments</h1>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>
          Monitor student dues, configure instant UPI gateways, verify proof screenshots, and authorize receipts.
        </p>
      </div>

      {dbError && (
        <div style={{
          backgroundColor: '#fee2e2',
          border: '1px solid #ef4444',
          borderRadius: '0.5rem',
          padding: '1rem',
          marginBottom: '2rem',
          color: '#991b1b',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}>
          <AlertCircle size={20} />
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Database Error:</strong> Failed to fetch payments data. {dbError}
          </div>
        </div>
      )}

      <AdminPaymentsManager 
        initialPayments={formattedPayments as any} 
        initialUpiConfig={upiConfig}
        planId={planId}
      />
    </div>
  );
}
