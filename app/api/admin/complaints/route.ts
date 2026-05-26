import { db } from '@/lib/db';
import { complaints } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getAdminContext } from '@/lib/auth';

export async function GET() {
  const admin = await getAdminContext();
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
  const admin = await getAdminContext();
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
