import { requireAdmin, getDbUser, isSuperAdmin } from '@/lib/auth';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { getUserSubscription } from '@/lib/db/subscription-helper';
import { DashboardLayout } from '@/components/ui/DashboardLayout';
import { headers } from 'next/headers';
import { ShieldAlert, CreditCard } from 'lucide-react';
import Link from 'next/link';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  
  const user = await getDbUser();
  const isSuper = user ? isSuperAdmin(user.email) : false;
  let isExpired = false;
  let expiryDate: Date | null = null;
  
  if (user && user.role === 'admin') {
    const subscription = await getUserSubscription(user.id);
    if (subscription) {
      expiryDate = new Date(subscription.endDate);
      if (subscription.status === 'expired' || expiryDate.getTime() <= Date.now()) {
        isExpired = true;
      }
    }
  }

  const headersList = await headers();
  const activePath = headersList.get('x-pathname') || '';
  const isBillingRoute = activePath.includes('/admin/billing');

  if (isExpired && !isBillingRoute) {
    return (
      <DashboardLayout sidebar={<AdminSidebar isSuperAdmin={isSuper} user={user} />} portalType="admin">
        <div style={{ background: '#0a1628', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 56px)', padding: '2rem' }}>
          <div style={{
            background: '#0d1f3d',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '2rem',
            padding: '3rem 2.5rem',
            maxWidth: '480px',
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            color: 'white'
          }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', margin: '0 auto 1.5rem' }}>
              <ShieldAlert size={36} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'white', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
              PGable Subscription Expired
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '2rem' }}>
              Your PG management plan has expired {expiryDate ? `on ${expiryDate.toLocaleDateString()}` : ''}. Please renew your plan or upgrade to continue using your dashboard.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link 
                href="/admin/billing" 
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  background: 'linear-gradient(135deg, #0060ad, #68abff)',
                  color: 'white',
                  padding: '0.9rem',
                  borderRadius: '1rem',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  boxShadow: '0 10px 20px rgba(0,96,173,0.3)',
                  transition: 'all 200ms ease'
                }}
              >
                <CreditCard size={18} /> Renew Subscription Now
              </Link>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebar={<AdminSidebar isSuperAdmin={isSuper} user={user} />} portalType="admin">
      {children}
    </DashboardLayout>
  );
}
