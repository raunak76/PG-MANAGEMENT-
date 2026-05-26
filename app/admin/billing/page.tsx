import { getDbUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { invoices, students, paymentRequests } from '@/lib/db/schema';
import { eq, count } from 'drizzle-orm';
import { getUserSubscription, PLANS } from '@/lib/db/subscription-helper';
import { BillingClient } from './BillingClient';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Billing & Plan — PGable Admin',
  description: 'Manage your PGable subscription plan and invoices.',
};

export default async function AdminBillingPage() {
  const user = await getDbUser();
  if (!user || user.role !== 'admin') {
    redirect('/sign-in');
  }

  const subscription = await getUserSubscription(user.id);
  
  const userInvoices = await db.query.invoices.findMany({
    where: eq(invoices.userId, user.id),
    orderBy: (inv, { desc }) => [desc(inv.createdAt)]
  });

  const userPaymentRequests = await db.query.paymentRequests.findMany({
    where: eq(paymentRequests.userId, user.id),
    orderBy: (pr, { desc }) => [desc(pr.createdAt)]
  });

  const [studentCountResult] = await db.select({ count: count() }).from(students);
  const studentCount = studentCountResult?.count ?? 0;

  return (
    <BillingClient 
      subscription={subscription} 
      invoices={userInvoices} 
      paymentRequests={userPaymentRequests}
      studentCount={studentCount}
      plans={PLANS}
    />
  );
}
