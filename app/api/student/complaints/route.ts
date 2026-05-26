import { db } from '@/lib/db';
import { students, complaints } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { getStudentUser } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const complaintSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10),
  category: z.enum(['maintenance', 'food', 'security', 'other']),
  priority: z.enum(['low', 'medium', 'high']),
});

export async function GET() {
  const sessionStudent = await getStudentUser();
  if (!sessionStudent) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const student = await db.query.students.findFirst({
    where: eq(students.id, sessionStudent.id),
    with: { complaints: { orderBy: (c, { desc }) => [desc(c.createdAt)] } },
  });

  return NextResponse.json({ complaints: student?.complaints ?? [] });
}

export async function POST(req: Request) {
  const sessionStudent = await getStudentUser();
  if (!sessionStudent) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const student = await db.query.students.findFirst({
    where: eq(students.id, sessionStudent.id),
  });

  if (!student) return NextResponse.json({ error: 'Student not found' }, { status: 404 });

  const body = await req.json();
  const parsed = complaintSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid data', details: parsed.error.flatten() }, { status: 400 });

  const [newComplaint] = await db.insert(complaints).values({
    studentId: student.id,
    ...parsed.data,
  }).returning();

  return NextResponse.json({ complaint: newComplaint }, { status: 201 });
}
