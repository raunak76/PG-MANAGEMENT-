import { db } from '@/lib/db';
import ComplaintsManager from '@/components/admin/ComplaintsManager';
import { AlertCircle } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminComplaintsPage() {
  let formattedComplaints: any[] = [];
  let dbError: string | null = null;

  try {
    const allComplaints = await db.query.complaints.findMany({
      orderBy: (c, { desc }) => [desc(c.createdAt)],
      with: {
        student: {
          with: {
            room: true,
          },
        },
      },
    });

    // Map and format relations to match ComplaintsManager types strictly
    formattedComplaints = allComplaints.map((c) => ({
      id: c.id,
      studentId: c.studentId,
      title: c.title,
      description: c.description,
      category: c.category as 'maintenance' | 'food' | 'security' | 'other',
      status: c.status as 'open' | 'in_progress' | 'resolved',
      priority: c.priority as 'low' | 'medium' | 'high',
      adminResponse: c.adminResponse,
      resolvedAt: c.resolvedAt,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      student: c.student ? {
        id: c.student.id,
        name: c.student.name,
        email: c.student.email,
        room: c.student.room ? {
          roomNumber: c.student.room.roomNumber
        } : null
      } : null
    }));
  } catch (error: any) {
    dbError = error.message || String(error);
    console.error('AdminComplaintsPage database query failed:', error);
  }

  return (
    <div className="p-4 md:p-8 max-w-[1100px] w-full mx-auto">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>Complaints</h1>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>Review, manage, and resolve student complaints</p>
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
            <strong>Database Error:</strong> Failed to fetch complaints data. {dbError}
          </div>
        </div>
      )}

      <ComplaintsManager initialComplaints={formattedComplaints} />
    </div>
  );
}
