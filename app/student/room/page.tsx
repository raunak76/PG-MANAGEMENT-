import { requireStudent } from '@/lib/auth';
import { db } from '@/lib/db';
import { students } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Home, Thermometer, Users, Layers, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export default async function StudentRoomPage() {
  const sessionStudent = await requireStudent();
  let student: any = null;
  let dbError: string | null = null;

  try {
    student = await db.query.students.findFirst({
      where: eq(students.id, sessionStudent.id),
      with: { room: true },
    });
  } catch (error: any) {
    dbError = error.message || String(error);
    console.error('StudentRoomPage database query failed:', error);
  }

  const room = student?.room;

  if (dbError) {
    return (
      <div style={{ padding: '2rem', maxWidth: 700 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', marginBottom: '2rem' }}>My Room</h1>
        <div style={{
          backgroundColor: '#fee2e2',
          border: '1px solid #ef4444',
          borderRadius: '0.5rem',
          padding: '1rem',
          color: '#991b1b',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}>
          <AlertCircle size={20} />
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Database Error:</strong> Failed to fetch room details. {dbError}
          </div>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div style={{ padding: '2rem', maxWidth: 700 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', marginBottom: '2rem' }}>My Room</h1>
        <Card>
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <AlertTriangle size={52} style={{ color: '#b45309', margin: '0 auto 1rem' }} />
            <p style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--on-surface)', marginBottom: '0.5rem' }}>No Room Assigned Yet</p>
            <p style={{ color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>
              Your room assignment is pending. Please contact your PG Admin to get a room assigned to you.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const typeCapacity: Record<string, number> = { single: 1, double: 2, triple: 3 };
  const capacity = typeCapacity[room.type];

  return (
    <div style={{ padding: '2rem', maxWidth: 800 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>My Room</h1>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>Your current accommodation details</p>
      </div>

      {/* Room Hero Card */}
      <Card style={{ marginBottom: '1.5rem', overflow: 'hidden' }}>
        <div style={{ height: 6, background: 'linear-gradient(135deg, #0060ad, #68abff)', marginTop: '-1.5rem', marginLeft: '-1.5rem', marginRight: '-1.5rem', marginBottom: '1.5rem' }} />

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ width: 80, height: 80, borderRadius: '1.25rem', background: 'linear-gradient(135deg, #dbeafe, #eff6ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Home size={40} style={{ color: '#0060ad' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>Room {room.roomNumber}</h2>
              <Badge variant={room.status as 'available' | 'occupied' | 'maintenance'}>{room.status}</Badge>
            </div>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem' }}>Floor {room.floor} · {room.type} sharing</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Monthly Rent</p>
            <p style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary)' }}>{formatCurrency(room.rentAmount)}</p>
          </div>
        </div>

        {/* Details Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--surface-low)' }}>
          {[
            { icon: <Layers size={18} />, label: 'Floor', value: `Floor ${room.floor}` },
            { icon: <Users size={18} />, label: 'Room Type', value: `${room.type} sharing` },
            { icon: <Thermometer size={18} />, label: 'Air Condition', value: room.ac ? 'Air Conditioned' : 'Non-AC' },
            { icon: <Users size={18} />, label: 'Capacity', value: `${capacity} person(s)` },
          ].map(({ icon, label, value }) => (
            <div key={label} style={{ padding: '1rem', background: 'var(--surface-low)', borderRadius: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem', color: 'var(--primary)' }}>
                {icon}
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
              </div>
              <p style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--on-surface)', textTransform: 'capitalize' }}>{value}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Amenities */}
      {room.amenities && room.amenities.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Room Amenities</CardTitle></CardHeader>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.625rem' }}>
            {room.amenities.map((amenity: string) => (
              <div key={amenity} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', padding: '0.4rem 0.875rem', background: 'var(--surface-low)', borderRadius: '9999px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--on-surface)' }}>
                <CheckCircle size={14} style={{ color: '#1a7f4e' }} />
                {amenity}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Description */}
      {room.description && (
        <Card style={{ marginTop: '1.5rem' }}>
          <CardHeader><CardTitle>Room Description</CardTitle></CardHeader>
          <p style={{ color: 'var(--on-surface-variant)', lineHeight: 1.7, fontSize: '0.9rem' }}>{room.description}</p>
        </Card>
      )}
    </div>
  );
}
