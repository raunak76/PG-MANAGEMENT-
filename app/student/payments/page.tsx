import { requireStudent } from '@/lib/auth';
import { db } from '@/lib/db';
import { students, payments } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import StudentPaymentsManager from '@/components/student/StudentPaymentsManager';
import fs from 'fs';
import path from 'path';

export default async function StudentPaymentsPage() {
  const sessionStudent = await requireStudent();
  
  let student = await db.query.students.findFirst({
    where: eq(students.id, sessionStudent.id),
    with: { 
      payments: { 
        orderBy: (p, { desc }) => [desc(p.createdAt)], 
        with: { room: true } 
      },
      room: true
    },
  });

  // Auto penalty check
  if (student && student.payments) {
    const overduePayments = student.payments.filter((p: any) => {
      return p.status !== 'approved' && p.status !== 'paid' && p.dueDate && new Date(p.dueDate) < new Date() && p.penaltyAmount === 0;
    });

    if (overduePayments.length > 0) {
      for (const p of overduePayments) {
        await db.update(payments)
          .set({
            status: 'overdue',
            penaltyAmount: 100,
            amount: p.amount + 100,
            updatedAt: new Date()
          })
          .where(eq(payments.id, p.id));
      }

      // Refetch
      student = await db.query.students.findFirst({
        where: eq(students.id, sessionStudent.id),
        with: { 
          payments: { 
            orderBy: (p, { desc }) => [desc(p.createdAt)], 
            with: { room: true } 
          },
          room: true
        },
      });
    }
  }

  const allPayments = student?.payments ?? [];
  const rentAmount = student?.room?.rentAmount ?? 0;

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
    console.error('Error loading UPI config inside student payments page:', error);
  }

  // Cast dynamic types to fit client Payment format safely
  const formattedPayments = allPayments.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    dueDate: p.dueDate ? p.dueDate.toISOString() : null,
    paidDate: p.paidDate ? p.paidDate.toISOString() : null,
    room: p.room ? { roomNumber: p.room.roomNumber } : null,
    penaltyAmount: p.penaltyAmount || 0,
  }));

  return (
    <div style={{ padding: '2rem', maxWidth: 1100 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>My PG Rent & Payments</h1>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>
          Record rent references, generate QR scanners, and review payment history.
        </p>
      </div>

      <StudentPaymentsManager 
        initialPayments={formattedPayments as any} 
        upiConfig={upiConfig}
        rentAmount={rentAmount}
      />
    </div>
  );
}
