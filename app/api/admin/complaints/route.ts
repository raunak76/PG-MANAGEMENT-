import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, complaints } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

async function requireAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  return user?.role === 'admin' ? user : null;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const allComplaints = await db.query.complaints.findMany({
    orderBy: (c, { desc }) => [desc(c.createdAt)],
    with: {
      student: {
        with: {
          room: true,
        },
      },
    },
  });

  return NextResponse.json({ complaints: allComplaints });
}

// PATCH /api/admin/complaints — update status/response
export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id, status, adminResponse } = await req.json();

  const updateData: any = { status, adminResponse, updatedAt: new Date() };
  if (status === 'resolved') {
    updateData.resolvedAt = new Date();
  }

  const [updated] = await db
    .update(complaints)
    .set(updateData)
    .where(eq(complaints.id, id))
    .returning();

  return NextResponse.json({ complaint: updated });
}
