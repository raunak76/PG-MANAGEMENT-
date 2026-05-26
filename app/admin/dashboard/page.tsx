import { db } from '@/lib/db';
import { users, students, rooms, payments, complaints } from '@/lib/db/schema';
import { eq, count, sql, or } from 'drizzle-orm';
import { StatsCard } from '@/components/ui/StatsCard';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Users, Building2, CreditCard, MessageSquare, TrendingUp, AlertCircle } from 'lucide-react';
import { formatCurrency, formatDate, timeAgo } from '@/lib/utils';

export const dynamic = 'force-dynamic';

async function getDashboardStats() {
  const [totalStudents] = await db.select({ count: count() }).from(students);
  const [totalRooms] = await db.select({ count: count() }).from(rooms);
  const [availableRooms] = await db.select({ count: count() }).from(rooms).where(eq(rooms.status, 'available'));
  const [pendingPayments] = await db.select({ count: count() }).from(payments).where(eq(payments.status, 'pending'));
  const [overduePayments] = await db.select({ count: count() }).from(payments).where(or(eq(payments.status, 'overdue'), eq(payments.status, 'rejected')));
  const [openComplaints] = await db.select({ count: count() }).from(complaints).where(eq(complaints.status, 'open'));

  const revenueResult = await db.select({ total: sql<number>`sum(${payments.amount})` })
    .from(payments).where(or(eq(payments.status, 'paid'), eq(payments.status, 'approved')));

  return {
    totalStudents: totalStudents.count,
    totalRooms: totalRooms.count,
    availableRooms: availableRooms.count,
    pendingPayments: pendingPayments.count,
    overduePayments: overduePayments.count,
    openComplaints: openComplaints.count,
    totalRevenue: revenueResult[0]?.total ?? 0,
  };
}

async function getRecentPayments() {
  return db.query.payments.findMany({
    limit: 5,
    orderBy: (p, { desc }) => [desc(p.createdAt)],
    with: { student: true, room: true },
  });
}

async function getRecentComplaints() {
  return db.query.complaints.findMany({
    limit: 5,
    orderBy: (c, { desc }) => [desc(c.createdAt)],
    with: {
      student: {
        with: {
          room: true,
        },
      },
    },
  });
}

export default async function AdminDashboardPage() {
  let stats = {
    totalStudents: 0,
    totalRooms: 0,
    availableRooms: 0,
    pendingPayments: 0,
    overduePayments: 0,
    openComplaints: 0,
    totalRevenue: 0,
  };
  let recentPayments: any[] = [];
  let recentComplaints: any[] = [];
  let dbError: string | null = null;

  try {
    const [fetchedStats, fetchedPayments, fetchedComplaints] = await Promise.all([
      getDashboardStats(),
      getRecentPayments(),
      getRecentComplaints(),
    ]);
    stats = fetchedStats;
    recentPayments = fetchedPayments;
    recentComplaints = fetchedComplaints;
  } catch (error: any) {
    dbError = error.message || String(error);
    console.error('AdminDashboardPage database query failed:', error);
  }

  const getBadgeVariant = (status: string) => {
    if (status === 'paid' || status === 'approved') return 'approved';
    if (status === 'overdue' || status === 'rejected') return 'rejected';
    return 'pending';
  };

  const getStatusText = (status: string) => {
    if (status === 'approved') return 'approved';
    if (status === 'rejected') return 'rejected';
    return status;
  };

  return (
    <div className="p-4 md:p-8 max-w-[1200px] w-full mx-auto">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>
          Admin Dashboard
        </h1>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>
          Welcome back! Here's what's happening at your PG today.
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
          flexDirection: 'column',
          gap: '0.25rem',
        }}>
          <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} />
            Database Connection Error
          </p>
          <p style={{ fontSize: '0.85rem' }}>
            Failed to load live data. Displaying fallback values. Details: {dbError}
          </p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="stagger-children" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <StatsCard title="Total Students" value={stats.totalStudents} icon={<Users size={22} />} color="#0060ad" bgColor="#dbeafe" change="Active residents" changeType="neutral" />
        <StatsCard title="Available Rooms" value={`${stats.availableRooms}/${stats.totalRooms}`} icon={<Building2 size={22} />} color="#1a7f4e" bgColor="#d1fae5" change="Rooms ready for occupancy" changeType="neutral" />
        <StatsCard title="Pending Payments" value={stats.pendingPayments} icon={<CreditCard size={22} />} color="#b45309" bgColor="#fef3c7" change={stats.overduePayments > 0 ? `${stats.overduePayments} overdue` : 'All on time'} changeType={stats.overduePayments > 0 ? 'down' : 'neutral'} />
        <StatsCard title="Open Complaints" value={stats.openComplaints} icon={<MessageSquare size={22} />} color="#635983" bgColor="#ede9fe" change="Needs attention" changeType={stats.openComplaints > 0 ? 'down' : 'neutral'} />
        <StatsCard title="Total Revenue" value={formatCurrency(stats.totalRevenue)} icon={<TrendingUp size={22} />} color="#0060ad" bgColor="#dbeafe" change="Collected payments" changeType="up" />
        <StatsCard title="Overdue Payments" value={stats.overduePayments} icon={<AlertCircle size={22} />} color="#a83836" bgColor="#fee2e2" change={stats.overduePayments > 0 ? 'Requires action' : 'None overdue'} changeType={stats.overduePayments > 0 ? 'down' : 'neutral'} />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent Payments */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Payments</CardTitle>
            <a href="/admin/payments" style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>View all →</a>
          </CardHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {recentPayments.length === 0 ? (
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>No payments recorded yet</p>
            ) : recentPayments.map((p) => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                <Avatar name={p.student?.name ?? 'Unknown'} size="sm" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.student?.name ?? 'Unknown Student'}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', textTransform: 'capitalize' }}>
                    {p.type} · {timeAgo(p.createdAt)}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>{formatCurrency(p.amount)}</p>
                  <Badge variant={getBadgeVariant(p.status)}>{getStatusText(p.status)}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent Complaints */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Complaints</CardTitle>
            <a href="/admin/complaints" style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>View all →</a>
          </CardHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {recentComplaints.length === 0 ? (
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>No complaints submitted yet</p>
            ) : recentComplaints.map((c) => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
                <Avatar name={c.student?.name ?? 'Unknown'} size="sm" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.title}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', display: 'flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap' }}>
                    <span>{c.student?.name}</span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--outline-variant)' }}>•</span>
                    <span style={{ fontWeight: 600, color: 'var(--primary)' }}>
                      🏠 {c.student?.room?.roomNumber ? `Room ${c.student.room.roomNumber}` : 'No Room'}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--outline-variant)' }}>•</span>
                    <span>{timeAgo(c.createdAt)}</span>
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                  <Badge variant={c.status as 'open' | 'in_progress' | 'resolved'}>{c.status.replace('_', ' ')}</Badge>
                  <Badge variant={c.priority as 'low' | 'medium' | 'high'}>{c.priority}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
