import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { students, rooms, roomTransfers } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { eq, and, ne } from 'drizzle-orm';
import { recalculateRoomStatus } from '@/lib/db/room-helper';


export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Authenticate Admin
    await requireAdmin();

    const { id } = await params;
    const body = await req.json();
    const { 
      roomId, bed, action, reason,
      parentName, parentPhone, 
      securityDepositAmount, refundableAmount, depositDeductions, 
      depositStatus, refundStatus 
    } = body;

    // Fetch the target student
    const student = await db.query.students.findFirst({
      where: eq(students.id, id),
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    // D. Update operational details (security deposits / emergency contacts)
    if (action === 'update_details') {
      await db
        .update(students)
        .set({
          parentName: parentName !== undefined ? parentName : student.parentName,
          parentPhone: parentPhone !== undefined ? parentPhone : student.parentPhone,
          securityDepositAmount: securityDepositAmount !== undefined ? Number(securityDepositAmount) : student.securityDepositAmount,
          refundableAmount: refundableAmount !== undefined ? Number(refundableAmount) : student.refundableAmount,
          depositDeductions: depositDeductions !== undefined ? Number(depositDeductions) : student.depositDeductions,
          depositStatus: depositStatus !== undefined ? depositStatus : student.depositStatus,
          refundStatus: refundStatus !== undefined ? refundStatus : student.refundStatus,
          updatedAt: new Date()
        })
        .where(eq(students.id, id));

      return NextResponse.json({ success: true, message: 'Student operational details updated successfully' });
    }

    const oldRoomId = student.roomId;

    // C. Deactivate, Remove, or Activate Student Action
    if (action === 'deactivate' || action === 'remove' || action === 'activate') {
      const newStatus = action === 'activate' ? 'active' : (action === 'deactivate' ? 'inactive' : 'removed');
      
      // Update student deactivation fields
      await db
        .update(students)
        .set({
          status: newStatus,
          ...(action === 'activate' ? {
            removedAt: null,
            removalReason: null,
            leavingDate: null,
            checkOutDate: null,
          } : {
            roomId: null, // vacates the room automatically!
            bed: null, // clear bed!
            checkOutDate: new Date(),
            removedAt: action === 'remove' ? new Date() : null,
            removalReason: reason || null,
            leavingDate: action === 'remove' ? new Date() : null,
          }),
          updatedAt: new Date(),
        })
        .where(eq(students.id, id));

      // Recalculate status for old room if it exists and we are vacating (deactivating/removing)
      if (action !== 'activate' && oldRoomId) {
        await recalculateRoomStatus(oldRoomId);
      }

      return NextResponse.json({ 
        success: true, 
        message: `Student successfully ${action === 'activate' ? 'activated' : action === 'deactivate' ? 'deactivated' : 'removed'}` 
      });
    }

    // E. Create and assign room instantly
    if (action === 'create_and_assign') {
      const { roomNumber, floor, type, ac, rentAmount } = body;

      if (!roomNumber) {
        return NextResponse.json({ error: 'Room number is required' }, { status: 400 });
      }

      if (!rentAmount || isNaN(Number(rentAmount)) || Number(rentAmount) <= 0) {
        return NextResponse.json({ error: 'Please provide a valid rent amount' }, { status: 400 });
      }

      // Check if room number already exists
      const existingRoom = await db.query.rooms.findFirst({
        where: eq(rooms.roomNumber, roomNumber),
      });

      if (existingRoom) {
        return NextResponse.json({ error: `Room number ${roomNumber} already exists` }, { status: 400 });
      }

      // Insert new room
      const [newRoom] = await db
        .insert(rooms)
        .values({
          roomNumber,
          floor: floor !== undefined ? Number(floor) : 1,
          type: type || 'single',
          ac: !!ac,
          rentAmount: Number(rentAmount),
          status: 'available', // Will be recalculated immediately below
        })
        .returning();

      // Log room transfer for student if old room existed
      if (oldRoomId) {
        await db.insert(roomTransfers).values({
          studentId: id,
          fromRoomId: oldRoomId,
          fromBed: student.bed,
          toRoomId: newRoom.id,
          toBed: 'A',
          reason: reason || 'Instant room creation and assignment',
          transferDate: new Date(),
        });
      }

      // Update student room details
      await db
        .update(students)
        .set({
          roomId: newRoom.id,
          bed: 'A',
          roomNumber: newRoom.roomNumber,
          roomType: newRoom.type,
          acType: newRoom.ac ? 'ac' : 'non-ac',
          checkOutDate: null,
          updatedAt: new Date(),
        })
        .where(eq(students.id, id));

      // Recalculate room status for the new room
      await recalculateRoomStatus(newRoom.id);

      // Recalculate room status for the old room
      if (oldRoomId) {
        await recalculateRoomStatus(oldRoomId);
      }

      return NextResponse.json({ 
        success: true, 
        message: `Room ${roomNumber} created and student assigned to Bed A successfully` 
      });
    }

    // A. Unassigning the student
    if (!roomId || roomId === 'none') {
      // Log Room Transfer if they had a room assigned
      if (oldRoomId) {
        await db.insert(roomTransfers).values({
          studentId: id,
          fromRoomId: oldRoomId,
          fromBed: student.bed,
          toRoomId: null,
          toBed: null,
          reason: reason || 'Room unassigned',
          transferDate: new Date(),
        });
      }

      // Set student's room_id to null
      await db
        .update(students)
        .set({ roomId: null, bed: null, roomNumber: null, roomType: null, acType: null, checkOutDate: new Date() })
        .where(eq(students.id, id));

      // Recalculate status for old room if it exists
      if (oldRoomId) {
        await recalculateRoomStatus(oldRoomId);
      }

      return NextResponse.json({ success: true, message: 'Room unassigned successfully' });
    }

    // B. Assigning to a room / bed
    const targetRoomId = roomId;
    const targetBed = bed; // e.g. 'A', 'B', 'C'
    
    if (oldRoomId === targetRoomId && student.bed === targetBed) {
      return NextResponse.json({ success: true, message: 'Student is already assigned to this room and bed' });
    }

    const room = await db.query.rooms.findFirst({
      where: eq(rooms.id, targetRoomId),
      with: { students: true },
    });

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    if (room.status === 'maintenance') {
      return NextResponse.json({ error: 'Selected room is currently under maintenance' }, { status: 400 });
    }

    // Check duplicate bed assignment in target room
    if (targetBed) {
      const activeOccupantWithSameBed = room.students.find(
        (s) => s.status === 'active' && s.bed === targetBed && s.id !== id
      );
      if (activeOccupantWithSameBed) {
        return NextResponse.json({ error: `Bed ${targetBed} in Room ${room.roomNumber} is already occupied by ${activeOccupantWithSameBed.name}` }, { status: 400 });
      }
    }

    const capacityMap = { single: 1, double: 2, triple: 3 };
    const capacity = capacityMap[room.type as 'single' | 'double' | 'triple'] || 1;
    const otherOccupantsCount = room.students.filter(s => s.status === 'active' && s.id !== id).length;

    if (otherOccupantsCount >= capacity) {
      return NextResponse.json({ error: 'Selected room has reached full capacity' }, { status: 400 });
    }

    // Log Room Transfer if the student had a room assigned previously
    if (oldRoomId && (oldRoomId !== targetRoomId || student.bed !== targetBed)) {
      await db.insert(roomTransfers).values({
        studentId: id,
        fromRoomId: oldRoomId,
        fromBed: student.bed,
        toRoomId: targetRoomId,
        toBed: targetBed,
        reason: reason || 'Admin room/bed transfer',
        transferDate: new Date(),
      });
    }

    // Update the student's room and bed
    await db
      .update(students)
      .set({ 
        roomId: targetRoomId, 
        bed: targetBed || null,
        roomNumber: room.roomNumber,
        roomType: room.type,
        acType: room.ac ? 'ac' : 'non-ac',
        checkOutDate: null
      })
      .where(eq(students.id, id));

    // Recalculate status for the new room
    await recalculateRoomStatus(targetRoomId);

    // Recalculate status for old room if it is different
    if (oldRoomId && oldRoomId !== targetRoomId) {
      await recalculateRoomStatus(oldRoomId);
    }

    return NextResponse.json({ success: true, message: 'Room and Bed assigned successfully' });
  } catch (error: any) {
    console.error('Failed to assign room:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
