import { db } from '@/lib/db';
import { students, messSchedule, payments } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requireStudent } from '@/lib/auth';
import StudentDashboardClient from './StudentDashboardClient';
import { AlertCircle } from 'lucide-react';

export default async function StudentDashboardPage() {
  const sessionStudent = await requireStudent();
  let dbStudent: any = null;
  let dbTodayMess: any = null;
  let dbError: string | null = null;
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  try {
    dbStudent = await db.query.students.findFirst({
      where: eq(students.id, sessionStudent.id),
      with: {
        room: true,
        payments: { orderBy: (p, { desc }) => [desc(p.createdAt)], limit: 5 },
        complaints: { orderBy: (c, { desc }) => [desc(c.createdAt)], limit: 10 },
        visitors: { orderBy: (v, { desc }) => [desc(v.createdAt)], limit: 10 },
        roomTransfers: {
          orderBy: (rt, { desc }) => [desc(rt.transferDate)],
          limit: 10,
          with: {
            fromRoom: true,
            toRoom: true
          }
        },
        messFeedback: { orderBy: (mf, { desc }) => [desc(mf.createdAt)], limit: 10 }
      },
    });

    // Auto penalty fee check: If payment due date is in the past, status is not paid/approved, and no penalty has been applied yet.
    if (dbStudent && dbStudent.payments) {
      const overduePayments = dbStudent.payments.filter((p: any) => {
        return p.status !== 'approved' && p.status !== 'paid' && p.dueDate && new Date(p.dueDate) < new Date() && p.penaltyAmount === 0;
      });

      if (overduePayments.length > 0) {
        for (const p of overduePayments) {
          await db.update(payments)
            .set({
              status: 'overdue',
              penaltyAmount: 100,
              amount: p.amount + 100,
              updatedAt: new Date()
            })
            .where(eq(payments.id, p.id));
        }

        // Refetch student data with new amounts and overdue statuses
        dbStudent = await db.query.students.findFirst({
          where: eq(students.id, sessionStudent.id),
          with: {
            room: true,
            payments: { orderBy: (p, { desc }) => [desc(p.createdAt)], limit: 5 },
            complaints: { orderBy: (c, { desc }) => [desc(c.createdAt)], limit: 10 },
            visitors: { orderBy: (v, { desc }) => [desc(v.createdAt)], limit: 10 },
            roomTransfers: {
              orderBy: (rt, { desc }) => [desc(rt.transferDate)],
              limit: 10,
              with: {
                fromRoom: true,
                toRoom: true
              }
            },
            messFeedback: { orderBy: (mf, { desc }) => [desc(mf.createdAt)], limit: 10 }
          },
        });
      }
    }

    dbTodayMess = await db.query.messSchedule.findFirst({
      where: eq(messSchedule.day, today),
    });
  } catch (error: any) {
    dbError = error.message || String(error);
    console.error('StudentDashboardPage database query failed:', error);
  }

  // Fallback if dbStudent not found but we are logged in, or if db fails
  const studentData = dbStudent || {
    id: sessionStudent.id,
    studentId: sessionStudent.studentId || 'STUDENT',
    name: sessionStudent.name || 'Student',
    email: sessionStudent.email || '',
    phone: '',
    avatarUrl: '',
    joinedAt: new Date(),
    roomId: null,
    room: null,
    payments: [],
    complaints: [],
    visitors: [],
    roomTransfers: [],
    messFeedback: [],
  };

  const serializedStudent = {
    id: studentData.id,
    studentId: studentData.studentId,
    name: studentData.name,
    email: studentData.email,
    phone: studentData.phone,
    avatarUrl: studentData.avatarUrl,
    joinedAt: studentData.joinedAt instanceof Date ? studentData.joinedAt.toISOString() : new Date().toISOString(),
    roomId: studentData.roomId,
    bed: studentData.bed || null,
    securityDepositAmount: studentData.securityDepositAmount || null,
    refundableAmount: studentData.refundableAmount || null,
    depositDeductions: studentData.depositDeductions || null,
    depositStatus: studentData.depositStatus || null,
    refundStatus: studentData.refundStatus || null,
    parentName: studentData.parentName || null,
    parentPhone: studentData.parentPhone || null,
    checkOutDate: studentData.checkOutDate instanceof Date ? studentData.checkOutDate.toISOString() : (studentData.checkOutDate || null),
    room: studentData.room ? {
      id: studentData.room.id,
      roomNumber: studentData.room.roomNumber,
      floor: studentData.room.floor,
      type: studentData.room.type,
      ac: studentData.room.ac,
      rentAmount: studentData.room.rentAmount,
      status: studentData.room.status,
    } : null,
    payments: (studentData.payments || []).map((p: any) => ({
      id: p.id,
      amount: p.amount,
      month: p.month,
      type: p.type,
      utrNumber: p.utrNumber,
      status: p.status,
      receiptNumber: p.receiptNumber,
      adminNote: p.adminNote,
      penaltyAmount: p.penaltyAmount || 0,
      createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : new Date().toISOString(),
      dueDate: p.dueDate ? (p.dueDate instanceof Date ? p.dueDate.toISOString() : p.dueDate) : null,
    })),
    complaints: (studentData.complaints || []).map((c: any) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      priority: c.priority,
      status: c.status,
      createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : new Date().toISOString(),
    })),
    visitors: (studentData.visitors || []).map((v: any) => ({
      id: v.id,
      visitorName: v.visitorName,
      phone: v.phone,
      relation: v.relation,
      entryTime: v.entryTime instanceof Date ? v.entryTime.toISOString() : v.entryTime,
      exitTime: v.exitTime instanceof Date ? v.exitTime.toISOString() : v.exitTime,
      status: v.status,
      createdAt: v.createdAt instanceof Date ? v.createdAt.toISOString() : v.createdAt,
    })),
    roomTransfers: (studentData.roomTransfers || []).map((rt: any) => ({
      id: rt.id,
      fromRoom: rt.fromRoom ? { roomNumber: rt.fromRoom.roomNumber } : null,
      fromBed: rt.fromBed,
      toRoom: rt.toRoom ? { roomNumber: rt.toRoom.roomNumber } : null,
      toBed: rt.toBed,
      transferDate: rt.transferDate instanceof Date ? rt.transferDate.toISOString() : rt.transferDate,
      reason: rt.reason,
    })),
    messFeedback: (studentData.messFeedback || []).map((mf: any) => ({
      id: mf.id,
      mealType: mf.mealType,
      rating: mf.rating,
      feedbackText: mf.feedbackText,
      createdAt: mf.createdAt instanceof Date ? mf.createdAt.toISOString() : mf.createdAt,
    })),
  };

  const serializedMess = dbTodayMess ? {
    id: dbTodayMess.id,
    day: dbTodayMess.day,
    breakfast: dbTodayMess.breakfast,
    lunch: dbTodayMess.lunch,
    dinner: dbTodayMess.dinner,
  } : null;

  return (
    <div style={{ width: '100%' }}>
      {dbError && (
        <div style={{
          backgroundColor: '#fee2e2',
          border: '1px solid #ef4444',
          borderRadius: '0.5rem',
          padding: '1rem',
          margin: '2rem auto',
          maxWidth: '1200px',
          color: '#991b1b',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}>
          <AlertCircle size={20} />
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Database Error:</strong> Failed to fetch live dashboard data. {dbError}
          </div>
        </div>
      )}
      <StudentDashboardClient 
        initialStudent={serializedStudent as any} 
        todayMess={serializedMess} 
        today={today} 
      />
    </div>
  );
}
