import { db } from '@/lib/db';
import { students, rooms } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { formatDate, formatCurrency } from '@/lib/utils';
import { Mail, Phone, MapPin, Calendar, ArrowLeft, Home, UserCheck, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import AssignRoomForm from '@/components/admin/AssignRoomForm';
import StudentOperationalManager from '@/components/admin/StudentOperationalManager';

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await db.query.students.findFirst({
    where: eq(students.id, id),
    with: {
      room: true,
      payments: { orderBy: (p, { desc }) => [desc(p.createdAt)], limit: 10 },
      complaints: { orderBy: (c, { desc }) => [desc(c.createdAt)], limit: 10 },
      visitors: { orderBy: (v, { desc }) => [desc(v.createdAt)] },
      roomTransfers: {
        orderBy: (rt, { desc }) => [desc(rt.transferDate)],
        with: { fromRoom: true, toRoom: true }
      },
    },
  });

  if (!student) notFound();

  // Stay Duration Calculation helper
  const joinedDate = student.joinedAt;
  const endDate = student.leavingDate || new Date();
  
  const diffTime = Math.abs(endDate.getTime() - joinedDate.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  let stayDurationText = `${diffDays} days`;
  if (diffDays >= 30) {
    const months = Math.floor(diffDays / 30);
    const remDays = diffDays % 30;
    stayDurationText = `${months} month${months > 1 ? 's' : ''}${remDays > 0 ? ` ${remDays} day${remDays > 1 ? 's' : ''}` : ''}`;
  }

  // Fetch all rooms with their assigned students to calculate availability dynamically
  const allRooms = await db.query.rooms.findMany({
    with: { 
      students: {
        where: (s, { eq }) => eq(s.status, 'active')
      }
    },
  });

  const capacityMap = { single: 1, double: 2, triple: 3 };

  const assignableRooms = allRooms
    .map((r) => ({
      id: r.id,
      roomNumber: r.roomNumber,
      floor: r.floor,
      type: r.type,
      ac: r.ac,
      rentAmount: r.rentAmount,
      status: r.status,
      occupancy: r.students.length,
      capacity: capacityMap[r.type as 'single' | 'double' | 'triple'] || 1,
      occupiedBeds: r.students
        .filter(s => s.id !== student.id)
        .map(s => s.bed)
        .filter(Boolean) as string[],
    }));

  return (
    <div style={{ padding: '2rem', maxWidth: 1000 }}>
      {/* Back Link */}
      <Link href="/admin/students" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--on-surface-variant)', textDecoration: 'none', fontSize: '0.875rem', marginBottom: '1.5rem', fontWeight: 600 }}>
        <ArrowLeft size={16} /> Back to Students
      </Link>

      {/* Profile Header */}
      <Card style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.5rem', flexWrap: 'wrap' }}>
          <Avatar name={student.name ?? 'Unknown'} imageUrl={student.avatarUrl} size="xl" />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.02em' }}>
                {student.name}
              </h2>
              <Badge variant="student">ID: {student.studentId}</Badge>
              {student.status === 'active' && <Badge variant="available">Active</Badge>}
              {student.status === 'inactive' && <Badge variant="pending" style={{ background: '#fef3c7', color: '#b25e00' }}>Inactive</Badge>}
              {student.status === 'removed' && <Badge variant="rejected" style={{ background: '#fee2e2', color: '#dc2626' }}>Removed</Badge>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>
                  <Mail size={14} /> {student.email}
                </div>
                {student.phone && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>
                    <Phone size={14} /> {student.phone}
                  </div>
                )}
                {student.address && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>
                    <MapPin size={14} /> {student.address}
                  </div>
                )}
                {student.parentName && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface-variant)', fontSize: '0.875rem', marginTop: '0.2rem', padding: '0.2rem 0.5rem', background: '#f0f9ff', borderRadius: '0.375rem', width: 'fit-content' }}>
                    <span>👨‍👩‍👦 <strong>Guardian:</strong> {student.parentName} ({student.parentPhone || 'No Phone'})</span>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', borderLeft: '1px solid var(--surface-low)', paddingLeft: '1rem' }}>
                <div style={{ fontSize: '0.875rem', color: 'var(--on-surface)' }}>
                  <strong>Check-in Date:</strong> {formatDate(student.joinedAt)}
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--on-surface)' }}>
                  <strong>Check-out Date:</strong> {student.leavingDate ? formatDate(student.leavingDate) : <span style={{ color: '#166534', fontWeight: 600 }}>Still Active</span>}
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--on-surface)' }}>
                  <strong>Total Stay Duration:</strong> <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{stayDurationText}</span>
                </div>
              </div>
            </div>

            {(student.status === 'inactive' || student.status === 'removed') && (
              <div style={{ 
                marginTop: '1.25rem', 
                padding: '1rem', 
                borderRadius: '0.75rem', 
                background: student.status === 'removed' ? '#fef2f2' : '#fffbeb',
                border: `1px solid ${student.status === 'removed' ? '#fee2e2' : '#fef3c7'}`,
                fontSize: '0.85rem'
              }}>
                <p style={{ fontWeight: 800, color: student.status === 'removed' ? '#dc2626' : '#b25e00', marginBottom: '0.25rem' }}>
                  Account Deactivated ({student.status.toUpperCase()})
                </p>
                {student.removedAt && (
                  <p style={{ color: 'var(--on-surface)', marginBottom: '0.2rem' }}>
                    <strong>Deactivation Date:</strong> {formatDate(student.removedAt)}
                  </p>
                )}
                <p style={{ color: 'var(--on-surface)', margin: 0 }}>
                  <strong>Removal Reason:</strong> {student.removalReason || 'No details provided by administrator.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Room Assignment & Boarding Section */}
      <Card style={{ marginBottom: '1.5rem' }}>
        <CardHeader>
          <CardTitle>Room Boarding & Assignment</CardTitle>
        </CardHeader>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', padding: '0.5rem 0' }}>
          {/* Left Side: Current Boarding Status */}
          <div style={{ 
            background: 'var(--surface-low)', 
            borderRadius: 'var(--radius-lg)', 
            padding: '1.5rem',
            border: '1px solid rgba(172,179,183,0.1)'
          }}>
            <p style={{ 
              fontSize: '0.75rem', 
              fontWeight: 700, 
              color: 'var(--on-surface-variant)', 
              letterSpacing: '0.05em', 
              textTransform: 'uppercase', 
              marginBottom: '1rem' 
            }}>
              Current Residence Status
            </p>
            {student.room ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{
                    width: '2.5rem',
                    height: '2.5rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(0, 96, 173, 0.1)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Home size={20} />
                  </div>
                  <div>
                    <span style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--on-surface)' }}>
                      Room {student.room.roomNumber}
                    </span>
                    <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>
                      Floor {student.room.floor}
                    </p>
                  </div>
                </div>
                
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '0.4rem', 
                  borderTop: '1px solid var(--surface-container)',
                  paddingTop: '0.75rem',
                  fontSize: '0.875rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--on-surface-variant)' }}>Room Type:</span>
                    <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{student.room.type} Sharing</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--on-surface-variant)' }}>Climate Control:</span>
                    <span style={{ fontWeight: 600 }}>{student.room.ac ? 'AC' : 'Non-AC'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--on-surface-variant)' }}>Monthly Rent:</span>
                    <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatCurrency(student.room.rentAmount)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center', 
                padding: '2rem 1rem', 
                textAlign: 'center',
                gap: '0.75rem',
                border: '2px dashed var(--outline-variant)',
                borderRadius: 'var(--radius-md)'
              }}>
                <ShieldAlert size={28} style={{ color: 'var(--warning)' }} />
                <div>
                  <p style={{ fontWeight: 700, color: 'var(--on-surface)', fontSize: '0.9rem' }}>No Room Assigned</p>
                  <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', marginTop: '0.25rem' }}>This resident is currently unboarded. Assign them a room to begin billing.</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Side: Interactive Room Selection Dropdown & Action button */}
          <div>
            <AssignRoomForm 
              studentId={student.id} 
              currentRoomId={student.roomId} 
              currentBed={student.bed}
              rooms={assignableRooms} 
            />
          </div>
        </div>
      </Card>

      {/* Bottom Grid for History and Complaints */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        {/* Payment History */}
        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
          </CardHeader>
          {student.payments.length === 0 ? (
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No payments yet</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {student.payments.map((p) => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem' }}>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: '0.875rem', textTransform: 'capitalize' }}>{p.type}</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Due: {p.dueDate ? formatDate(p.dueDate) : formatDate(p.createdAt)}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontWeight: 700 }}>{formatCurrency(p.amount)}</p>
                    <Badge variant={p.status === 'approved' || p.status === 'paid' ? 'paid' : (p.status === 'rejected' || p.status === 'overdue' ? 'overdue' : 'pending') as any}>{p.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Complaints */}
        <Card>
          <CardHeader>
            <CardTitle>Complaints</CardTitle>
          </CardHeader>
          {student.complaints.length === 0 ? (
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No complaints filed</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {student.complaints.map((c) => (
                <div key={c.id} style={{ padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                    <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{c.title}</p>
                    <Badge variant={c.status as 'open' | 'in_progress' | 'resolved'}>{c.status.replace('_', ' ')}</Badge>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', textTransform: 'capitalize' }}>{c.category} · {c.priority} priority</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Operational Manager (Deposits, emergency contacts, visitor approvals, room transfers) */}
      {(() => {
        const formattedStudent = {
          ...student,
          securityDepositAmount: student.securityDepositAmount ? Number(student.securityDepositAmount) : 0,
          refundableAmount: student.refundableAmount ? Number(student.refundableAmount) : 0,
          depositDeductions: student.depositDeductions ? Number(student.depositDeductions) : 0,
          depositStatus: student.depositStatus || 'unpaid',
          refundStatus: student.refundStatus || 'none',
          visitors: student.visitors.map((v) => ({
            ...v,
            entryTime: v.entryTime.toISOString(),
            exitTime: v.exitTime.toISOString(),
            createdAt: v.createdAt.toISOString(),
          })),
          roomTransfers: student.roomTransfers.map((rt) => ({
            ...rt,
            transferDate: rt.transferDate.toISOString(),
            fromRoom: rt.fromRoom ? { roomNumber: rt.fromRoom.roomNumber } : null,
            toRoom: rt.toRoom ? { roomNumber: rt.toRoom.roomNumber } : null,
          })),
        };
        return <StudentOperationalManager student={formattedStudent as any} />;
      })()}
    </div>
  );
}
