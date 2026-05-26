import { db } from '@/lib/db';
import { rooms, students, payments } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Users, Thermometer, Layers, ArrowLeft, Home, CheckCircle } from 'lucide-react';
import Link from 'next/link';

export default async function RoomDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const room = await db.query.rooms.findFirst({
    where: eq(rooms.id, id),
    with: {
      students: true,
      payments: {
        limit: 10,
        orderBy: (p, { desc }) => [desc(p.createdAt)],
        with: { student: true }
      },
    },
  });

  if (!room) notFound();

  const typeCapacity = { single: 1, double: 2, triple: 3 };
  const capacity = typeCapacity[room.type];
  const occupancy = room.students.length;

  return (
    <div style={{ padding: '2rem', maxWidth: 900 }}>
      <Link href="/admin/rooms" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--on-surface-variant)', textDecoration: 'none', fontSize: '0.875rem', marginBottom: '1.5rem', fontWeight: 600 }}>
        <ArrowLeft size={16} /> Back to Rooms
      </Link>

      {/* Room Header */}
      <Card style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div style={{ width: 52, height: 52, borderRadius: '1rem', background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Home size={26} style={{ color: '#0060ad' }} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>Room {room.roomNumber}</h2>
                <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>Floor {room.floor}</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem', color: 'var(--on-surface-variant)' }}>
                <Users size={15} /> <span style={{ textTransform: 'capitalize' }}>{room.type} sharing ({occupancy}/{capacity})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem', color: 'var(--on-surface-variant)' }}>
                <Thermometer size={15} /> {room.ac ? 'Air Conditioned' : 'Non-AC'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem', color: 'var(--on-surface-variant)' }}>
                <Layers size={15} /> Floor {room.floor}
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Badge variant={room.status as 'available' | 'occupied' | 'maintenance'} style={{ fontSize: '0.85rem', padding: '0.35rem 0.875rem' }}>{room.status}</Badge>
            <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)', marginTop: '0.75rem' }}>{formatCurrency(room.rentAmount)}<span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--on-surface-variant)' }}>/month</span></p>
          </div>
        </div>

        {/* Occupancy bar */}
        <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--surface-low)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Occupancy</span>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)' }}>{occupancy}/{capacity} beds</span>
          </div>
          <div style={{ height: 8, background: 'var(--surface-container)', borderRadius: '9999px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(occupancy / capacity) * 100}%`, background: 'linear-gradient(135deg, #0060ad, #68abff)', borderRadius: '9999px', transition: 'width 600ms ease' }} />
          </div>
        </div>

        {/* Amenities */}
        {room.amenities && room.amenities.length > 0 && (
          <div style={{ marginTop: '1.25rem' }}>
            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.6rem' }}>Amenities</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {room.amenities.map((amenity: string) => (
                <div key={amenity} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.75rem', background: 'var(--surface-low)', borderRadius: '9999px', fontSize: '0.8rem', color: 'var(--on-surface)', fontWeight: 500 }}>
                  <CheckCircle size={12} style={{ color: '#1a7f4e' }} /> {amenity}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Current Residents */}
        <Card>
          <CardHeader><CardTitle>Current Residents</CardTitle></CardHeader>
          {room.students.length === 0 ? (
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No residents assigned</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              {room.students.map((s) => (
                <Link key={s.id} href={`/admin/students/${s.id}`} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem' }}>
                  <Avatar name={s.name ?? 'Unknown'} size="sm" />
                  <div>
                    <p style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--on-surface)' }}>{s.name}</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>{s.email ?? s.studentId}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Payment History */}
        <Card>
          <CardHeader><CardTitle>Payment History</CardTitle></CardHeader>
          {room.payments.length === 0 ? (
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No payments for this room</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {room.payments.map((p) => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.625rem', background: 'var(--surface-low)', borderRadius: '0.625rem' }}>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: '0.8.rem', textTransform: 'capitalize' }}>{p.student?.name} — {p.type}</p>
                    <p style={{ fontSize: '0.7rem', color: 'var(--on-surface-variant)' }}>{p.dueDate ? formatDate(p.dueDate) : formatDate(p.createdAt)}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>{formatCurrency(p.amount)}</p>
                    <Badge variant={p.status === 'approved' || p.status === 'paid' ? 'paid' : (p.status === 'rejected' || p.status === 'overdue' ? 'overdue' : 'pending') as any}>{p.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
