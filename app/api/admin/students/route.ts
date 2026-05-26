import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { students, rooms } from '@/lib/db/schema';
import { requireAdmin, getDbUser } from '@/lib/auth';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { recalculateRoomStatus } from '@/lib/db/room-helper';
import { checkStudentLimit } from '@/lib/db/subscription-helper';


export async function POST(req: Request) {
  try {
    // 1. Authenticate Admin
    await requireAdmin();
    const user = await getDbUser();
    if (user) {
      const limitOk = await checkStudentLimit(user.id);
      if (!limitOk) {
        return NextResponse.json({ 
          error: 'Student capacity limit reached. Please upgrade your plan in the Billing & Plan section.' 
        }, { status: 403 });
      }
    }

    const body = await req.json();
    const { name, email, password, aadharNumber, roomId, bed } = body;

    // Validate core fields
    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Missing name, email, or password' }, { status: 400 });
    }

    // Validate optional Aadhar
    if (aadharNumber && aadharNumber.trim() !== '') {
      const sanitizedAadhar = aadharNumber.replace(/\s+/g, '');
      if (!/^\d{12}$/.test(sanitizedAadhar)) {
        return NextResponse.json({ error: 'Aadhar Number must be exactly 12 digits' }, { status: 400 });
      }
    }

    let roomRecord: any = null;

    // If room is assigned during creation
    if (roomId && roomId !== 'none') {
      // Fetch room and currently assigned students
      roomRecord = await db.query.rooms.findFirst({
        where: eq(rooms.id, roomId),
        with: {
          students: {
            where: (s, { eq }) => eq(s.status, 'active')
          },
        },
      });

      if (!roomRecord) {
        return NextResponse.json({ error: 'Selected room does not exist' }, { status: 404 });
      }

      if (roomRecord.status === 'maintenance') {
        return NextResponse.json({ error: 'Selected room is under maintenance and cannot be assigned' }, { status: 400 });
      }

      const capacity = roomRecord.type === 'single' ? 1 : roomRecord.type === 'double' ? 2 : 3;
      if (roomRecord.students.filter((s: any) => s.status === 'active').length >= capacity) {
        return NextResponse.json({ error: 'Selected room is already fully occupied' }, { status: 400 });
      }

      // Check duplicate bed assignment
      if (bed) {
        const activeOccupantWithSameBed = roomRecord.students.find(
          (s: any) => s.status === 'active' && s.bed === bed
        );
        if (activeOccupantWithSameBed) {
          return NextResponse.json({ error: `Bed ${bed} in Room ${roomRecord.roomNumber} is already occupied by ${activeOccupantWithSameBed.name}` }, { status: 400 });
        }
      }
    }

    // Generate sequential student ID (e.g. PG2026001)
    const currentYear = new Date().getFullYear();
    const existingStudents = await db.query.students.findMany({ columns: { id: true } });
    const nextSeqNum = String(existingStudents.length + 1).padStart(3, '0');
    const studentId = `PG${currentYear}${nextSeqNum}`;

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Prepare insert values
    const insertValues: any = {
      studentId,
      name,
      email,
      passwordHash,
      aadharNumber: aadharNumber ? aadharNumber.trim() : null,
      adminId: user?.id || 'mock-admin-id',
    };

    if (roomRecord) {
      insertValues.roomId = roomRecord.id;
      insertValues.roomNumber = roomRecord.roomNumber;
      insertValues.roomType = roomRecord.type;
      insertValues.acType = roomRecord.ac ? 'ac' : 'non-ac';
      insertValues.bed = bed || null;
    }

    // Insert student record
    const [newStudent] = await db
      .insert(students)
      .values(insertValues)
      .returning();

    // If student was assigned to a room, recalculate room status
    if (roomRecord) {
      await recalculateRoomStatus(roomRecord.id);
    }

    return NextResponse.json({
      success: true,
      studentId: newStudent.studentId,
      password: password, // return the original password for display in success dialog
      assignedRoom: roomRecord ? `Room ${roomRecord.roomNumber}` : 'None Assigned Yet',
      assignedBed: newStudent.bed || null,
    });
  } catch (error: any) {
    console.error('Failed to create student:', error);
    return NextResponse.json({ error: error.message || 'Failed to create student account' }, { status: 500 });
  }
}
