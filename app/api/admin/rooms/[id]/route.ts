import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { rooms, students } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { recalculateRoomStatus } from '@/lib/db/room-helper';


const roomUpdateSchema = z.object({
  roomNumber: z.string().min(1).optional(),
  floor: z.number().int().min(0).optional(),
  type: z.enum(['single', 'double', 'triple']).optional(),
  ac: z.boolean().optional(),
  rentAmount: z.number().int().min(0).optional(),
  status: z.enum(['available', 'occupied', 'maintenance']).optional(),
  description: z.string().optional().nullable(),
  amenities: z.array(z.string()).optional().nullable(),
});

// PATCH /api/admin/rooms/[id] - Edit room details
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const parsed = roomUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid data format', details: parsed.error.flatten() }, { status: 400 });
    }

    // Fetch the room to verify existence
    const existingRoom = await db.query.rooms.findFirst({
      where: eq(rooms.id, id),
    });

    if (!existingRoom) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    // Update fields
    const updatedValues = {
      ...parsed.data,
      updatedAt: new Date(),
    };

    const [updatedRoom] = await db
      .update(rooms)
      .set(updatedValues)
      .where(eq(rooms.id, id))
      .returning();

    // Recalculate status dynamically after editing details (e.g. if room type capacity changed)
    await recalculateRoomStatus(id);

    // Fetch the updated room again to return the correct recalculated status to client
    const finalRoom = await db.query.rooms.findFirst({
      where: eq(rooms.id, id),
    });

    return NextResponse.json({ success: true, room: finalRoom || updatedRoom, message: 'Room details updated successfully' });
  } catch (error: any) {
    console.error('Failed to update room:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/admin/rooms/[id] - Delete a room
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    // Fetch the room with assigned students
    const room = await db.query.rooms.findFirst({
      where: eq(rooms.id, id),
      with: { students: true },
    });

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    // Check if there are active residents in this room
    if (room.students.length > 0) {
      return NextResponse.json({
        error: `Cannot delete room ${room.roomNumber} because it currently has ${room.students.length} resident(s). Please unassign the students first.`,
      }, { status: 400 });
    }

    // Delete the room safely
    await db.delete(rooms).where(eq(rooms.id, id));

    return NextResponse.json({ success: true, message: `Room ${room.roomNumber} deleted successfully` });
  } catch (error: any) {
    console.error('Failed to delete room:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
