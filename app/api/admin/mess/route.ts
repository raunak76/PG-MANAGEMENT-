import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { messSchedule } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

const messUpdateSchema = z.object({
  day: z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']),
  breakfast: z.string().default(''),
  lunch: z.string().default(''),
  dinner: z.string().default(''),
});

// GET /api/admin/mess - Fetch all mess schedules
export async function GET() {
  try {
    const schedule = await db.query.messSchedule.findMany({
      orderBy: (m, { asc }) => [asc(m.day)],
    });
    return NextResponse.json({ schedule });
  } catch (error: any) {
    console.error('Failed to fetch mess schedule:', error);
    return NextResponse.json({ error: 'Failed to fetch schedule' }, { status: 500 });
  }
}

// POST /api/admin/mess - Save/Upsert a single day's meal schedule
export async function POST(req: Request) {
  try {
    // 1. Authenticate Admin
    await requireAdmin();

    const body = await req.json();
    const parsed = messUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid data format', details: parsed.error.flatten() }, { status: 400 });
    }

    const { day, breakfast, lunch, dinner } = parsed.data;

    // Check if the schedule entry already exists for this day
    const existing = await db.query.messSchedule.findFirst({
      where: eq(messSchedule.day, day),
    });

    if (existing) {
      // Update existing record
      const [updated] = await db
        .update(messSchedule)
        .set({
          breakfast,
          lunch,
          dinner,
          updatedAt: new Date(),
        })
        .where(eq(messSchedule.id, existing.id))
        .returning();

      return NextResponse.json({ success: true, schedule: updated, message: `${day.toUpperCase()} schedule updated successfully!` });
    } else {
      // Create new record
      const [created] = await db
        .insert(messSchedule)
        .values({
          day,
          breakfast,
          lunch,
          dinner,
        })
        .returning();

      return NextResponse.json({ success: true, schedule: created, message: `${day.toUpperCase()} schedule created successfully!` }, { status: 201 });
    }
  } catch (error: any) {
    console.error('Failed to save mess schedule:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
