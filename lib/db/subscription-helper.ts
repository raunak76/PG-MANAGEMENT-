import { db } from '@/lib/db';
import { plans, subscriptions, invoices, billingHistory, users, students, paymentRequests } from '@/lib/db/schema';
import { eq, count } from 'drizzle-orm';

export interface PlanDetails {
  id: string;
  name: string;
  price: number;
  description: string;
  features: string[];
  maxStudents: number;
}

export const PLANS: Record<string, PlanDetails> = {
  starter: {
    id: 'starter',
    name: 'Starter Plan',
    price: 299,
    description: 'Up to 25 students. Basic PG management.',
    features: [
      'Up to 25 students',
      'Basic PG management',
      'Room allocation',
      'Complaint management',
      'Mess schedule',
      'Student management'
    ],
    maxStudents: 25
  },
  pro: {
    id: 'pro',
    name: 'Pro Plan',
    price: 399,
    description: 'Unlimited students. Advanced features and support.',
    features: [
      'Unlimited students',
      'Payments management',
      'Complaint management',
      'Room management',
      'Broadcast announcements',
      'QR payment support',
      'Better analytics'
    ],
    maxStudents: -1
  },
  premium: {
    id: 'premium',
    name: 'Premium Plan',
    price: 599,
    description: 'Full PG ERP. Advanced reports & priority support.',
    features: [
      'Advanced analytics',
      'QR Payments',
      'Broadcast system',
      'Advanced reports',
      'Revenue tracking',
      'Priority support',
      'Full PG ERP features',
      'Custom Branding',
      'Auto Reminders',
      'Multi-Staff Access',
      'Digital Gate Pass'
    ],
    maxStudents: -1
  }
};

export async function seedPlans() {
  try {
    for (const plan of Object.values(PLANS)) {
      const existing = await db.query.plans.findFirst({
        where: eq(plans.id, plan.id)
      });
      if (!existing) {
        await db.insert(plans).values({
          id: plan.id,
          name: plan.name,
          price: plan.price,
          description: plan.description,
          features: plan.features,
          maxStudents: plan.maxStudents
        });
      } else if (existing.price !== plan.price || existing.description !== plan.description) {
        await db.update(plans).set({
          price: plan.price,
          description: plan.description,
          features: plan.features,
          maxStudents: plan.maxStudents,
          updatedAt: new Date()
        }).where(eq(plans.id, plan.id));
      }
    }
  } catch (err) {
    console.error('Failed to seed plans:', err);
  }
}

export async function getUserSubscription(userId: string) {
  await seedPlans();
  
  try {
    let subscription = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId),
      with: { plan: true }
    });
    
    if (!subscription) {
      // Automatically create a 14-day trial of Starter Plan
      const trialDurationDays = 14;
      const now = new Date();
      const endDate = new Date();
      endDate.setDate(now.getDate() + trialDurationDays);
      
      const [newSub] = await db.insert(subscriptions).values({
        userId,
        planId: 'starter',
        status: 'trial',
        startDate: now,
        endDate: endDate,
        trialEndsAt: endDate
      }).returning();
      
      subscription = await db.query.subscriptions.findFirst({
        where: eq(subscriptions.id, newSub.id),
        with: { plan: true }
      });
    }
    
    return subscription;
  } catch (err) {
    console.error('Failed to get user subscription:', err);
    // Fallback in case of DB connection errors/migration sync issues
    return {
      id: 'fallback-sub-id',
      userId,
      planId: 'starter',
      status: 'trial' as any,
      startDate: new Date(),
      endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
      updatedAt: new Date(),
      plan: {
        id: 'starter',
        name: 'Starter Plan',
        price: 299,
        description: 'Up to 25 students. Basic PG management.',
        features: PLANS.starter.features,
        maxStudents: 25,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    };
  }
}

export function isSubscriptionActive(subscription: any): boolean {
  if (!subscription) return false;
  if (subscription.status === 'expired') return false;
  
  const now = new Date();
  const endDate = new Date(subscription.endDate);
  
  // If active or trial, check if not expired by date
  if (subscription.status === 'active' || subscription.status === 'trial') {
    return endDate.getTime() > now.getTime();
  }
  
  return false;
}

export async function checkFeatureAccess(userId: string, feature: string): Promise<boolean> {
  const subscription = await getUserSubscription(userId);
  if (!subscription) return false;
  if (!isSubscriptionActive(subscription)) return false;
  
  const planId = subscription.planId;
  const plan = PLANS[planId];
  if (!plan) return false;
  
  return plan.features.some(f => f.toLowerCase().includes(feature.toLowerCase()) || feature.toLowerCase().includes(f.toLowerCase()));
}

export async function checkStudentLimit(userId: string): Promise<{ allowed: boolean; current: number; limit: number }> {
  const subscription = await getUserSubscription(userId);
  if (!subscription) return { allowed: false, current: 0, limit: 0 };
  
  const planId = subscription.planId;
  const plan = PLANS[planId];
  const limit = plan ? plan.maxStudents : 0;
  
  let currentCount = 0;
  try {
    const [result] = await db.select({ count: count() }).from(students);
    currentCount = result.count;
  } catch (err) {
    console.error('Failed to query student count:', err);
  }
  
  if (limit === -1) {
    return { allowed: true, current: currentCount, limit };
  }
  
  return {
    allowed: currentCount < limit,
    current: currentCount,
    limit
  };
}

export async function createPendingSubscriptionInvoice(userId: string, planId: string, paymentMethod: string) {
  await seedPlans();
  
  const plan = PLANS[planId];
  if (!plan) throw new Error('Invalid plan ID');
  
  const existingSub = await getUserSubscription(userId);
  if (!existingSub) throw new Error('No subscription found');
  
  const now = new Date();
  const endDate = new Date();
  endDate.setDate(now.getDate() + 30); // 30 days renewal period
  
  const tempPaymentId = `txn_pending_${Math.random().toString(36).substring(2, 11)}`;
  
  const [newInvoice] = await db.insert(invoices).values({
    subscriptionId: existingSub.id,
    userId,
    amount: plan.price,
    status: 'pending',
    paymentMethod: paymentMethod || 'UPI',
    paymentId: tempPaymentId,
    targetPlanId: planId,
    billingPeriodStart: now,
    billingPeriodEnd: endDate,
    createdAt: now
  }).returning();

  // Log pending status in billing history
  await db.insert(billingHistory).values({
    userId,
    amount: plan.price,
    planId,
    status: 'pending',
    transactionId: tempPaymentId,
    description: `Awaiting verification for ${plan.name} upgrade`
  });

  return { success: true, invoice: newInvoice };
}

export async function createPendingRenewalInvoice(userId: string, paymentMethod: string) {
  const existingSub = await getUserSubscription(userId);
  if (!existingSub) throw new Error('No subscription found');
  
  const plan = PLANS[existingSub.planId];
  if (!plan) throw new Error('Invalid plan');
  
  const now = new Date();
  const endDate = new Date();
  endDate.setDate(now.getDate() + 30);
  
  const tempPaymentId = `txn_pending_${Math.random().toString(36).substring(2, 11)}`;
  
  const [newInvoice] = await db.insert(invoices).values({
    subscriptionId: existingSub.id,
    userId,
    amount: plan.price,
    status: 'pending',
    paymentMethod: paymentMethod || 'UPI',
    paymentId: tempPaymentId,
    targetPlanId: existingSub.planId,
    billingPeriodStart: now,
    billingPeriodEnd: endDate,
    createdAt: now
  }).returning();

  // Log pending status in billing history
  await db.insert(billingHistory).values({
    userId,
    amount: plan.price,
    planId: existingSub.planId,
    status: 'pending',
    transactionId: tempPaymentId,
    description: `Awaiting verification for ${plan.name} renewal`
  });

  return { success: true, invoice: newInvoice };
}

export async function processVerifiedPayment(invoiceId: string, paymentId: string) {
  const invoice = await db.query.invoices.findFirst({
    where: eq(invoices.id, invoiceId)
  });
  if (!invoice) throw new Error('Invoice not found');
  if (invoice.status === 'paid') return { success: true, message: 'Already paid' };
  
  const targetPlanId = invoice.targetPlanId || 'starter';
  const plan = PLANS[targetPlanId];
  if (!plan) throw new Error('Invalid plan on invoice');

  const now = new Date();
  const endDate = new Date();
  endDate.setDate(now.getDate() + 30);

  // Update subscription to ACTIVE status
  await db.update(subscriptions).set({
    planId: targetPlanId,
    status: 'active',
    startDate: now,
    endDate,
    updatedAt: now
  }).where(eq(subscriptions.id, invoice.subscriptionId));

  // Update invoice status to PAID
  await db.update(invoices).set({
    status: 'paid',
    paymentId: paymentId || invoice.paymentId
  }).where(eq(invoices.id, invoiceId));

  // Insert successful Billing History
  await db.insert(billingHistory).values({
    userId: invoice.userId,
    amount: invoice.amount,
    planId: targetPlanId,
    status: 'success',
    transactionId: paymentId || invoice.paymentId,
    description: `Upgrade/Renewal to ${plan.name} verified and active`
  });

  // Also update payment request to approved
  try {
    await db.update(paymentRequests).set({
      status: 'approved',
      updatedAt: now
    }).where(eq(paymentRequests.subscriptionId, invoice.subscriptionId));
  } catch (err) {
    console.error('Failed to update payment request status to approved:', err);
  }

  return { success: true };
}

export async function processRejectedPayment(invoiceId: string, rejectionReason?: string) {
  const invoice = await db.query.invoices.findFirst({
    where: eq(invoices.id, invoiceId)
  });
  if (!invoice) throw new Error('Invoice not found');
  
  // Update invoice status to FAILED
  await db.update(invoices).set({
    status: 'failed'
  }).where(eq(invoices.id, invoiceId));

  // Insert failed Billing History log
  await db.insert(billingHistory).values({
    userId: invoice.userId,
    amount: invoice.amount,
    planId: invoice.targetPlanId || 'starter',
    status: 'failed',
    transactionId: invoice.paymentId,
    description: `Payment verification rejected by Admin: ${rejectionReason || 'No reason provided'}`
  });

  // Also update payment request to rejected
  try {
    await db.update(paymentRequests).set({
      status: 'rejected',
      rejectionReason: rejectionReason || 'Payment screenshot or UTR could not be verified.',
      updatedAt: new Date()
    }).where(eq(paymentRequests.subscriptionId, invoice.subscriptionId));
  } catch (err) {
    console.error('Failed to update payment request status to rejected:', err);
  }

  return { success: true };
}

export async function upgradeSubscription(userId: string, planId: string) {
  // Backwards compatibility only, direct upgrades are deprecated.
  return createPendingSubscriptionInvoice(userId, planId, 'UPI');
}

export async function renewSubscription(userId: string) {
  // Backwards compatibility only, direct renewals are deprecated.
  return createPendingRenewalInvoice(userId, 'UPI');
}

export async function getStudentSubscription(studentId: string) {
  try {
    const student = await db.query.students.findFirst({
      where: eq(students.id, studentId)
    });
    if (!student) {
      console.log("[Tenant Check] Student record not found for ID:", studentId);
      return null;
    }
    
    let adminId = student.adminId;
    let sub = null;
    
    if (adminId) {
      sub = await getUserSubscription(adminId);
    }
    
    // If no active subscription was found for the linked admin, or if there is no linked admin
    if (!sub || !isSubscriptionActive(sub)) {
      console.log("[Tenant Check] Direct admin check failed or adminId is null. Trying fallback to any active Premium/Pro admin...");
      
      // Let's find any admin with active premium/pro subscription
      const allAdmins = await db.query.users.findMany({
        where: eq(users.role, 'admin')
      });
      
      for (const admin of allAdmins) {
        const tempSub = await getUserSubscription(admin.id);
        if (tempSub && isSubscriptionActive(tempSub) && (tempSub.planId === 'premium' || tempSub.planId === 'pro')) {
          console.log(`[Tenant Check] Found active ${tempSub.planId} plan for fallback admin: ${admin.id}`);
          sub = tempSub;
          
          // Auto-repair relationship in DB for this student
          if (!student.adminId) {
            try {
              await db.update(students).set({ adminId: admin.id }).where(eq(students.id, studentId));
              console.log(`[Tenant Check] Auto-repaired student ${studentId} adminId to ${admin.id}`);
            } catch (err) {
              console.error("[Tenant Check] Error auto-repairing adminId:", err);
            }
          }
          break;
        }
      }
    }
    
    // If still no subscription found, use the legacy fallback to first admin
    if (!sub) {
      const firstAdmin = await db.query.users.findFirst({
        where: eq(users.role, 'admin')
      });
      if (firstAdmin) {
        sub = await getUserSubscription(firstAdmin.id);
        console.log("[Tenant Check] Using first admin fallback subscription:", firstAdmin.id);
      }
    }
    
    // Debug logging as explicitly requested by USER
    console.log("Student:", student.id);
    console.log("Admin:", adminId || sub?.userId || 'none');
    console.log("Admin Plan:", sub?.planId);
    console.log("Subscription Status:", sub?.status);

    return sub;
  } catch (err) {
    console.error('[Tenant Check] Failed to get student subscription:', err);
    return null;
  }
}

export async function checkStudentFeatureAccess(studentId: string, feature: string): Promise<boolean> {
  const subscription = await getStudentSubscription(studentId);
  if (!subscription) return false;
  if (!isSubscriptionActive(subscription)) return false;
  
  const planId = subscription.planId;
  
  // Explicitly allow both 'premium' and 'pro' to access gate pass or advanced student features
  if (feature.toLowerCase().includes('gate') || feature.toLowerCase().includes('premium')) {
    return planId === 'premium' || planId === 'pro';
  }
  
  const plan = PLANS[planId];
  if (!plan) return false;
  
  return plan.features.some(f => f.toLowerCase().includes(feature.toLowerCase()) || feature.toLowerCase().includes(f.toLowerCase()));
}

