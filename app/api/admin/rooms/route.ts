import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, rooms } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';

async function requireAdmin() {
  if (process.env.NODE_ENV === 'development') {
    return { id: 'mock-admin-id', role: 'admin', name: 'Mock Admin' };
  }
  const { userId } = await auth();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  return user?.role === 'admin' ? user : null;
}

const roomSchema = z.object({
  roomNumber: z.string().min(1),
  floor: z.number().int().min(1),
  type: z.enum(['single', 'double', 'triple']),
  ac: z.boolean(),
  rentAmount: z.number().int().min(0),
  status: z.enum(['available', 'occupied', 'maintenance']).optional(),
  description: z.string().optional(),
  amenities: z.array(z.string()).optional(),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const allRooms = await db.query.rooms.findMany({
    with: { students: true },
    orderBy: (r, { asc }) => [asc(r.floor), asc(r.roomNumber)],
  });

  return NextResponse.json({ rooms: allRooms });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  const parsed = roomSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid data', details: parsed.error.flatten() }, { status: 400 });

  const [newRoom] = await db.insert(rooms).values(parsed.data).returning();
  return NextResponse.json({ room: newRoom }, { status: 201 });
}
