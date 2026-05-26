import { requireStudent } from '@/lib/auth';
import { db } from '@/lib/db';
import { students } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MessageSquare, Plus, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { formatDate, formatDateTime, timeAgo } from '@/lib/utils';
import Link from 'next/link';

export default async function StudentComplaintsPage() {
  const sessionStudent = await requireStudent();
  const student = await db.query.students.findFirst({
    where: eq(students.id, sessionStudent.id),
    with: {
      room: true,
      complaints: { orderBy: (c, { desc }) => [desc(c.createdAt)] }
    },
  });

  const allComplaints = student?.complaints ?? [];

  return (
    <div style={{ padding: '2rem', maxWidth: 900 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>My Complaints</h1>
          <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>Track your submitted complaints</p>
        </div>
        <Link href="/student/complaints/new" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.7rem 1.25rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #0060ad, #68abff)', color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem', boxShadow: '0 4px 16px rgba(0,96,173,0.3)' }}>
          <Plus size={16} /> New Complaint
        </Link>
      </div>

      {allComplaints.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <CheckCircle2 size={52} style={{ color: '#1a7f4e', margin: '0 auto 1rem' }} />
            <p style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--on-surface)', marginBottom: '0.5rem' }}>No complaints yet!</p>
            <p style={{ color: 'var(--on-surface-variant)', marginBottom: '1.5rem' }}>Everything seems to be going well. If you face any issue, submit a complaint.</p>
            <Link href="/student/complaints/new" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.7rem 1.5rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #0060ad, #68abff)', color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem' }}>
              <Plus size={16} /> Submit Your First Complaint
            </Link>
          </div>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {allComplaints.map((c) => (
            <div key={c.id} style={{ background: 'white', borderRadius: '1.25rem', padding: '1.5rem', boxShadow: 'var(--shadow-card)', border: '1px solid rgba(172,179,183,0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--on-surface)', marginBottom: '0.2rem' }}>{c.title}</h3>
                  <p style={{ 
                    fontSize: '0.8rem', 
                    color: 'var(--on-surface-variant)', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.4rem', 
                    flexWrap: 'wrap',
                    marginTop: '0.15rem'
                  }}>
                    <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{c.category}</span>
                    <span style={{ color: 'var(--outline-variant, #ccc)' }}>•</span>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '9999px',
                      background: 'linear-gradient(135deg, rgba(0, 96, 173, 0.08), rgba(104, 171, 255, 0.08))',
                      border: '1px solid rgba(0, 96, 173, 0.15)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textTransform: 'none',
                      color: '#0060ad',
                    }}>
                      <span>🏠</span> {student?.room?.roomNumber ? `Room ${student.room.roomNumber}` : 'No Room Assigned'}
                    </span>
                    <span style={{ color: 'var(--outline-variant, #ccc)' }}>•</span>
                    <span>Submitted {timeAgo(c.createdAt)}</span>
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                  <Badge variant={c.priority as 'low' | 'medium' | 'high'}>{c.priority}</Badge>
                  <Badge variant={c.status as 'open' | 'in_progress' | 'resolved'}>
                    {c.status === 'resolved' ? '✔ Resolved' : c.status.replace('_', ' ')}
                  </Badge>
                </div>
              </div>

              <p style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)', lineHeight: 1.65 }}>{c.description}</p>

              {c.adminResponse && (
                <div style={{
                  marginTop: '1rem',
                  padding: '0.875rem 1rem',
                  background: c.status === 'resolved' 
                    ? 'linear-gradient(135deg, #d1fae5, #ecfdf5)' 
                    : 'linear-gradient(135deg, #dbeafe, #eff6ff)',
                  borderRadius: '0.875rem',
                  borderLeft: c.status === 'resolved' 
                    ? '4px solid #1a7f4e' 
                    : '4px solid #0060ad'
                }}>
                  <p style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    color: c.status === 'resolved' ? '#1a7f4e' : '#0060ad',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    marginBottom: '0.3rem'
                  }}>
                    {c.status === 'resolved' ? 'Resolution Comments' : 'Admin Response'}
                  </p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--on-surface)', lineHeight: 1.6 }}>{c.adminResponse}</p>
                </div>
              )}

              <div style={{ marginTop: '0.875rem', paddingTop: '0.875rem', borderTop: '1px solid var(--surface-low)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                {c.status === 'open' && <AlertCircle size={14} style={{ color: '#0060ad' }} />}
                {c.status === 'in_progress' && <Clock size={14} style={{ color: '#b45309' }} />}
                {c.status === 'resolved' && <CheckCircle2 size={14} style={{ color: '#1a7f4e' }} />}
                <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>
                  {c.status === 'resolved' && c.resolvedAt
                    ? `Resolved on: ${formatDateTime(c.resolvedAt)}`
                    : `Last updated: ${formatDate(c.updatedAt)}`}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
