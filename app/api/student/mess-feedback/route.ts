import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { messFeedback } from '@/lib/db/schema';
import { getStudentUser } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const student = await getStudentUser();
    if (!student) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { mealType, rating, feedbackText } = body;

    if (!mealType || rating === undefined) {
      return NextResponse.json({ error: 'Meal type and rating are required' }, { status: 400 });
    }

    const [newFeedback] = await db.insert(messFeedback).values({
      studentId: student.id,
      mealType,
      rating: Number(rating),
      feedbackText: feedbackText || null,
    }).returning();

    return NextResponse.json({ success: true, feedback: newFeedback });
  } catch (error: any) {
    console.error('Failed to submit mess feedback:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
