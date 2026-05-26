import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { expenses } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { desc } from 'drizzle-orm';

export async function GET() {
  try {
    await requireAdmin();
    const list = await db.query.expenses.findMany({
      orderBy: [desc(expenses.date)],
    });
    return NextResponse.json(list);
  } catch (error: any) {
    console.error('Failed to get expenses:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch expenses' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const { title, category, amount, date, notes } = await req.json();

    if (!title || !category || !amount) {
      return NextResponse.json({ error: 'Missing title, category, or amount' }, { status: 400 });
    }

    const parsedAmount = parseInt(amount, 10);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be a positive integer' }, { status: 400 });
    }

    const [newExpense] = await db
      .insert(expenses)
      .values({
        title: title.trim(),
        category: category.trim(),
        amount: parsedAmount,
        date: date ? new Date(date) : new Date(),
        notes: notes ? notes.trim() : null,
      })
      .returning();

    return NextResponse.json({ success: true, expense: newExpense });
  } catch (error: any) {
    console.error('Failed to save expense:', error);
    return NextResponse.json({ error: error.message || 'Failed to record expense' }, { status: 500 });
  }
}
