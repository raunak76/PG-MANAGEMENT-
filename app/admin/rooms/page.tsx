import { db } from '@/lib/db';
import RoomsManager from '@/components/admin/RoomsManager';
import { AlertCircle } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminRoomsPage() {
  let roomsData: any[] = [];
  let dbError: string | null = null;

  try {
    const allRooms = await db.query.rooms.findMany({
      with: { 
        students: {
          where: (s, { eq }) => eq(s.status, 'active'),
          columns: {
            id: true,
            name: true,
            email: true,
            studentId: true
          }
        }
      },
      orderBy: (r, { asc }) => [asc(r.floor), asc(r.roomNumber)],
    });

    // Map to enforce type compatibility
    roomsData = allRooms.map((r) => ({
      id: r.id,
      roomNumber: r.roomNumber,
      floor: r.floor,
      type: r.type as 'single' | 'double' | 'triple',
      ac: r.ac,
      rentAmount: r.rentAmount,
      status: r.status as any,
      description: r.description,
      amenities: r.amenities,
      students: r.students,
    }));
  } catch (error: any) {
    dbError = error.message || String(error);
    console.error('AdminRoomsPage database query failed:', error);
  }

  return (
    <div style={{ padding: dbError ? '2rem' : 0, maxWidth: 1200, margin: '0 auto' }}>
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
            <strong>Database Error:</strong> Failed to fetch rooms data. {dbError}
          </div>
        </div>
      )}
      <RoomsManager initialRooms={roomsData} />
    </div>
  );
}
