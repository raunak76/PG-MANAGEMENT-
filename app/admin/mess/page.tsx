import { db } from '@/lib/db';
import MessManager from '@/components/admin/MessManager';
import MessFeedbackViewer from '@/components/admin/MessFeedbackViewer';

export const dynamic = 'force-dynamic';

export default async function AdminMessPage() {
  const schedule = await db.query.messSchedule.findMany();

  const formattedSchedule = schedule.map((item) => ({
    id: item.id,
    day: item.day as 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday',
    breakfast: item.breakfast,
    lunch: item.lunch,
    dinner: item.dinner,
  }));

  // Fetch student feedback
  const feedbacks = await db.query.messFeedback.findMany({
    orderBy: (mf, { desc }) => [desc(mf.createdAt)],
    with: {
      student: {
        with: { room: true }
      }
    }
  });

  const serializedFeedbacks = feedbacks.map(f => ({
    id: f.id,
    mealType: f.mealType,
    rating: f.rating,
    feedbackText: f.feedbackText,
    createdAt: f.createdAt.toISOString(),
    student: {
      name: f.student?.name || 'Unknown Student',
      room: f.student?.room ? {
        roomNumber: f.student.room.roomNumber
      } : null
    }
  }));

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  return (
    <div style={{ padding: '2rem', maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>Mess Schedule & Feedback</h1>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>
          Weekly meal schedule — Today is <strong style={{ color: 'var(--primary)', textTransform: 'capitalize' }}>{today}</strong>
        </p>
      </div>

      <MessManager initialSchedule={formattedSchedule} />

      <MessFeedbackViewer feedbacks={serializedFeedbacks} />
    </div>
  );
}
