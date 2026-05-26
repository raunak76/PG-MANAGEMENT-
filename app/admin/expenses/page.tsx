import { db } from '@/lib/db';
import { payments, expenses } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import ExpenseTrackerClient from './ExpenseTrackerClient';

export default async function AdminExpensesPage() {
  // Fetch all expenses sorted by date
  const allExpenses = await db.query.expenses.findMany({
    orderBy: [desc(expenses.date)],
  });

  // Fetch approved payments to calculate Total Income
  const approvedPayments = await db.query.payments.findMany({
    where: eq(payments.status, 'approved'),
  });

  const totalIncome = approvedPayments.reduce((acc, p) => acc + p.amount, 0);
  const totalExpenses = allExpenses.reduce((acc, e) => acc + e.amount, 0);
  const netProfit = totalIncome - totalExpenses;

  // Serialize to avoid hydration warnings
  const serializedExpenses = allExpenses.map(e => ({
    id: e.id,
    title: e.title,
    category: e.category,
    amount: e.amount,
    date: e.date.toISOString(),
    notes: e.notes,
  }));

  return (
    <div style={{ padding: '2rem', maxWidth: 1200 }}>
      <ExpenseTrackerClient
        initialExpenses={serializedExpenses}
        totalIncome={totalIncome}
        initialTotalExpenses={totalExpenses}
        initialNetProfit={netProfit}
      />
    </div>
  );
}
