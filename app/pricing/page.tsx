import { getDbUser } from '@/lib/auth';
import { getUserSubscription, PLANS } from '@/lib/db/subscription-helper';
import { PricingClient } from './PricingClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pricing Plans — PGable',
  description: 'Flexible SaaS pricing plans for smart PG & Hostel management. Choose between Starter, Pro, and Premium plans.',
};

export default async function PricingPage() {
  const user = await getDbUser();
  
  let currentSubscription = null;
  if (user && user.role === 'admin') {
    currentSubscription = await getUserSubscription(user.id);
  }

  // Convert PLANS object into an array ordered by price
  const plansArray = Object.values(PLANS).sort((a, b) => a.price - b.price);

  return (
    <PricingClient 
      user={user} 
      currentSubscription={currentSubscription} 
      plans={plansArray} 
    />
  );
}
