import { getDbUser, isSuperAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { subscriptions, invoices, users } from '@/lib/db/schema';
import { eq, gt, and, sql, count } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { seedPlans } from '@/lib/db/subscription-helper';
import { SuperAdminClient } from './SuperAdminClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Super Admin Dashboard — PGable',
  description: 'Track subscribers, monthly recurring revenue, and active subscription statistics.',
};

export default async function SuperAdminPage() {
  const user = await getDbUser();
  if (!user || user.role !== 'admin') {
    redirect('/sign-in');
  }

  const isSuper = isSuperAdmin(user.email);
  if (!isSuper) {
    redirect('/admin');
  }

  // Ensure plans are seeded in case this is the first page loaded
  await seedPlans();

  // 1. Total Subscribers count
  const [totalSubscribersResult] = await db.select({ count: count() }).from(subscriptions);
  const totalSubscribers = totalSubscribersResult?.count ?? 0;

  // 2. Active, Trial, Expired splits
  const [activeCountResult] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.status, 'active'));
  const activeCount = activeCountResult?.count ?? 0;

  const [trialCountResult] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.status, 'trial'));
  const trialCount = trialCountResult?.count ?? 0;

  const [expiredCountResult] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.status, 'expired'));
  const expiredCount = expiredCountResult?.count ?? 0;

  // 3. Plan distributions
  const [starterCountResult] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.planId, 'starter'));
  const starterCount = starterCountResult?.count ?? 0;

  const [proCountResult] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.planId, 'pro'));
  const proCount = proCountResult?.count ?? 0;

  const [premiumCountResult] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.planId, 'premium'));
  const premiumCount = premiumCountResult?.count ?? 0;

  // 4. Monthly Revenue (sum of invoices in last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const revenueResult = await db.select({ total: sql<number>`sum(${invoices.amount})` })
    .from(invoices)
    .where(and(eq(invoices.status, 'paid'), gt(invoices.createdAt, thirtyDaysAgo)));
  const monthlyRevenue = revenueResult[0]?.total ?? 0;

  // 5. Expiring subscriptions (next 10 days)
  const now = new Date();
  const tenDaysFromNow = new Date();
  tenDaysFromNow.setDate(now.getDate() + 10);
  
  const expiringSubList = await db.query.subscriptions.findMany({
    where: and(
      sql`${subscriptions.endDate} >= ${now}`,
      sql`${subscriptions.endDate} <= ${tenDaysFromNow}`
    ),
    with: {
      user: true,
      plan: true
    },
    orderBy: [subscriptions.endDate]
  });

  // 6. Recent invoice logs
  const recentInvoices = await db.query.invoices.findMany({
    limit: 10,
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

  // 7. Load all payment requests
  const recentPaymentRequests = await db.query.paymentRequests.findMany({
    orderBy: (pr, { desc }) => [desc(pr.createdAt)],
    with: {
      user: true,
      plan: true,
      subscription: true
    }
  });

  return (
    <SuperAdminClient 
      stats={{
        totalSubscribers,
        activeCount,
        trialCount,
        expiredCount,
        starterCount,
        proCount,
        premiumCount,
        monthlyRevenue
      }}
      expiringSubscriptions={expiringSubList}
      recentInvoices={recentInvoices}
      paymentRequests={recentPaymentRequests}
    />
  );
}
