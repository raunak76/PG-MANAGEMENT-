import { db } from '@/lib/db';
import { students, rooms } from '@/lib/db/schema';
import StudentsListManager from '@/components/admin/StudentsListManager';
import { AlertCircle } from 'lucide-react';

export default async function AdminStudentsPage() {
  let serializedStudents: any[] = [];
  let roomsData: any[] = [];
  let dbError: string | null = null;

  try {
    const allStudents = await db.query.students.findMany({
      with: { room: true },
      orderBy: (s, { desc }) => [desc(s.joinedAt)],
    });

    const allRooms = await db.query.rooms.findMany({
      with: { 
        students: {
          where: (s, { eq }) => eq(s.status, 'active')
        }
      },
      orderBy: (r, { asc }) => [asc(r.roomNumber)],
    });

    // Map to pass simple serializable values to Client Component
    roomsData = allRooms.map(r => ({
      id: r.id,
      roomNumber: r.roomNumber,
      floor: r.floor,
      type: r.type,
      ac: r.ac,
      status: r.status,
      occupantsCount: r.students.length,
      capacity: r.type === 'single' ? 1 : r.type === 'double' ? 2 : 3,
      occupiedBeds: r.students.map(s => s.bed).filter(Boolean),
    }));

    // Safe ISO-serialization for server-to-client boundaries
    serializedStudents = allStudents.map(student => ({
      id: student.id,
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      phone: student.phone,
      status: student.status,
      avatarUrl: student.avatarUrl,
      joinedAt: student.joinedAt.toISOString(),
      roomId: student.roomId,
      room: student.room ? {
        id: student.room.id,
        roomNumber: student.room.roomNumber,
        floor: student.room.floor
      } : null,
      removedAt: student.removedAt ? student.removedAt.toISOString() : null,
      removalReason: student.removalReason,
    }));
  } catch (error: any) {
    dbError = error.message || String(error);
    console.error('AdminStudentsPage database query failed:', error);
  }

  return (
    <div className="p-4 md:p-8 max-w-[1200px] w-full mx-auto">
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
            <strong>Database Error:</strong> Failed to fetch students data. {dbError}
          </div>
        </div>
      )}
      <StudentsListManager initialStudents={serializedStudents as any} rooms={roomsData} />
    </div>
  );
}
