import { db } from './index';
import { rooms } from './schema';
import { eq } from 'drizzle-orm';

export async function recalculateRoomStatus(roomId: string): Promise<string> {
  const room = await db.query.rooms.findFirst({
    where: eq(rooms.id, roomId),
    with: {
      students: {
        where: (s, { eq }) => eq(s.status, 'active'),
      },
    },
  });

  if (!room) return 'available';

  if (room.status === 'maintenance') {
    return 'maintenance';
  }

  const capacityMap = { single: 1, double: 2, triple: 3 };
  const capacity = capacityMap[room.type as 'single' | 'double' | 'triple'] || 1;
  const activeOccupants = room.students.length;

  let newStatus: 'available' | 'partially_occupied' | 'full' | 'maintenance' = 'available';
  if (activeOccupants === 0) {
    newStatus = 'available';
  } else if (activeOccupants >= capacity) {
    newStatus = 'full';
  } else {
    newStatus = 'partially_occupied';
  }

  await db
    .update(rooms)
    .set({ status: newStatus, updatedAt: new Date() })
    .where(eq(rooms.id, roomId));

  return newStatus;
}
