'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { 
  Plus, Search, Download, DollarSign, Calendar, FileText, X, 
  Wifi, Zap, ShoppingCart, Users, Wrench, Flame, CreditCard, Sparkles 
} from 'lucide-react';

interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  notes: string | null;
}

interface ExpenseTrackerClientProps {
  initialExpenses: Expense[];
  totalIncome: number;
  initialTotalExpenses: number;
  initialNetProfit: number;
}

const CATEGORIES = [
  { value: 'Electricity Bill', icon: <Zap size={16} />, color: '#eab308', bg: 'rgba(234,179,8,0.1)' },
  { value: 'WiFi Bill', icon: <Wifi size={16} />, color: '#0ea5e9', bg: 'rgba(14,165,233,0.1)' },
  { value: 'Grocery', icon: <ShoppingCart size={16} />, color: '#22c55e', bg: 'rgba(34,197,94,0.1)' },
  { value: 'Staff Salary', icon: <Users size={16} />, color: '#a855f7', bg: 'rgba(168,85,247,0.1)' },
  { value: 'Maintenance', icon: <Wrench size={16} />, color: '#f97316', bg: 'rgba(249,115,22,0.1)' },
  { value: 'Gas Cylinder', icon: <Flame size={16} />, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
  { value: 'Other Expenses', icon: <CreditCard size={16} />, color: '#64748b', bg: 'rgba(100,116,139,0.1)' },
];

export default function ExpenseTrackerClient({
  initialExpenses,
  totalIncome,
  initialTotalExpenses,
  initialNetProfit
}: ExpenseTrackerClientProps) {
  const [expensesList, setExpensesList] = useState<Expense[]>(initialExpenses);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].value);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  // Toast helper
  const triggerToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Electricity Split State
  const [isSplitModalOpen, setIsSplitModalOpen] = useState(false);
  const [splitAmount, setSplitAmount] = useState('');
  const [splitMonth, setSplitMonth] = useState(new Date().toLocaleString('default', { month: 'long', year: 'numeric' }));
  const [splitType, setSplitType] = useState('student');
  const [splitting, setSplitting] = useState(false);

  const handleSplitElectricity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!splitAmount || !splitMonth) {
      triggerToast('Please fill in amount and month', 'error');
      return;
    }

    setSplitting(true);
    try {
      const res = await fetch('/api/admin/electricity/split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(splitAmount),
          month: splitMonth,
          splitType
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to split electricity bill');

      triggerToast(data.message || 'Electricity bill split successfully!');
      setSplitAmount('');
      setIsSplitModalOpen(false);
    } catch (err: any) {
      triggerToast(err.message || 'Failed to split electricity bill', 'error');
    } finally {
      setSplitting(false);
    }
  };

  // Calculations
  const calculatedTotalExpenses = expensesList.reduce((acc, e) => acc + e.amount, 0);
  const calculatedNetProfit = totalIncome - calculatedTotalExpenses;

  // Filtered List
  const filteredExpenses = expensesList.filter(e => {
    const matchesSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (e.notes && e.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'all' || e.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Submit Handler
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !amount) {
      triggerToast('Please fill in title and amount', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          amount,
          date,
          notes: notes || null
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to record expense');

      const newExpense = {
        ...data.expense,
        date: new Date(data.expense.date).toISOString()
      };

      setExpensesList(prev => [newExpense, ...prev]);
      triggerToast('Expense recorded successfully!');
      
      // Reset form
      setTitle('');
      setAmount('');
      setNotes('');
      setIsModalOpen(false);
    } catch (err: any) {
      triggerToast(err.message || 'Failed to record expense', 'error');
    } finally {
      setLoading(false);
    }
  };

  // CSV Exporter
  const handleExportCSV = () => {
    if (expensesList.length === 0) {
      triggerToast('No expenses recorded to export', 'error');
      return;
    }

    const headers = ['Date', 'Title', 'Category', 'Amount (INR)', 'Notes'];
    const rows = expensesList.map(e => [
      formatDate(e.date),
      `"${e.title.replace(/"/g, '""')}"`,
      e.category,
      e.amount,
      `"${(e.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `PGable_Expenses_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('Expenses exported successfully!');
  };

  const getCategoryIcon = (categoryStr: string) => {
    const found = CATEGORIES.find(c => c.value === categoryStr);
    return found ? found.icon : <FileText size={16} />;
  };

  const getCategoryStyle = (categoryStr: string) => {
    const found = CATEGORIES.find(c => c.value === categoryStr);
    return found ? { color: found.color, backgroundColor: found.bg } : { color: '#64748b', backgroundColor: 'rgba(100,116,139,0.1)' };
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Toast Alert */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 9999,
          background: toast.type === 'success' ? '#14532d' : '#7f1d1d',
          color: 'white',
          padding: '1rem 1.5rem',
          borderRadius: '0.75rem',
          boxShadow: 'var(--shadow-lg)',
          fontSize: '0.9rem',
          fontWeight: 600,
          border: '1px solid rgba(255,255,255,0.1)',
          animation: 'slideIn 300ms ease-out'
        }}>
          {toast.text}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Expense Management <Sparkles size={24} style={{ color: 'var(--primary)' }} />
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.35rem', fontSize: '0.9rem' }}>
            Track your PG operational expenditures, monitor total approved income, and verify net profitability.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={handleExportCSV}
            className="btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem', borderRadius: '0.75rem', fontSize: '0.875rem', fontWeight: 600 }}
          >
            <Download size={16} /> Export CSV
          </button>
          <button
            onClick={() => setIsSplitModalOpen(true)}
            style={{
              background: '#eab308',
              color: 'black',
              border: 'none',
              padding: '0.6rem 1.2rem',
              borderRadius: '0.75rem',
              fontWeight: 700,
              fontSize: '0.875rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <Zap size={16} /> Split Electricity Bill
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              background: 'var(--primary)',
              color: 'white',
              border: 'none',
              padding: '0.6rem 1.2rem',
              borderRadius: '0.75rem',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <Plus size={16} /> Record Expense
          </button>
        </div>
      </div>

      {/* Financial KPIs Banner */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        {/* Income Card */}
        <Card style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)', border: '1px solid rgba(34,197,94,0.1)' }}>
          <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Verified Income</p>
          <p style={{ fontSize: '2.25rem', fontWeight: 900, color: '#14532d', marginTop: '0.5rem' }}>{formatCurrency(totalIncome)}</p>
          <p style={{ fontSize: '0.75rem', color: '#166534', marginTop: '0.25rem' }}>Calculated from approved rent receipts</p>
        </Card>

        {/* Expenses Card */}
        <Card style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #fef2f2, #fee2e2)', border: '1px solid rgba(239,68,68,0.1)' }}>
          <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#991b1b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Expenses</p>
          <p style={{ fontSize: '2.25rem', fontWeight: 900, color: '#7f1d1d', marginTop: '0.5rem' }}>{formatCurrency(calculatedTotalExpenses)}</p>
          <p style={{ fontSize: '0.75rem', color: '#991b1b', marginTop: '0.25rem' }}>Sum of all registered bill types</p>
        </Card>

        {/* Profit Card */}
        <Card style={{ 
          padding: '1.5rem', 
          background: calculatedNetProfit >= 0 ? 'linear-gradient(135deg, #eff6ff, #dbeafe)' : 'linear-gradient(135deg, #fffbeb, #fef3c7)',
          border: `1px solid ${calculatedNetProfit >= 0 ? 'rgba(59,130,246,0.1)' : 'rgba(245,158,11,0.1)'}` 
        }}>
          <p style={{ fontSize: '0.85rem', fontWeight: 700, color: calculatedNetProfit >= 0 ? '#1e40af' : '#92400e', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Net Operating Profit</p>
          <p style={{ fontSize: '2.25rem', fontWeight: 900, color: calculatedNetProfit >= 0 ? '#1e3a8a' : '#78350f', marginTop: '0.5rem' }}>
            {formatCurrency(calculatedNetProfit)}
          </p>
          <p style={{ fontSize: '0.75rem', color: calculatedNetProfit >= 0 ? '#1e40af' : '#92400e', marginTop: '0.25rem' }}>
            {calculatedNetProfit >= 0 ? 'Surplus recorded' : 'Deficit recorded'} (Income - Expenses)
          </p>
        </Card>
      </div>

      {/* Filter and Search Controls */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1.25rem',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1.5rem'
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1', maxWidth: '380px' }}>
          <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--outline)' }} />
          <input
            className="form-input"
            placeholder="Search expenses by title or details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '2.5rem', background: 'white' }}
          />
        </div>

        {/* Categories Tab Selector */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          overflowX: 'auto',
          paddingBottom: '0.25rem',
          maxWidth: '100%'
        }}>
          <button
            onClick={() => setSelectedCategory('all')}
            style={{
              padding: '0.45rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              borderRadius: '0.75rem',
              border: selectedCategory === 'all' ? '1px solid var(--primary)' : '1px solid var(--surface-low)',
              background: selectedCategory === 'all' ? 'rgba(0,96,173,0.06)' : 'white',
              color: selectedCategory === 'all' ? 'var(--primary)' : 'var(--on-surface-variant)',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            All Categories
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              style={{
                padding: '0.45rem 1rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                borderRadius: '0.75rem',
                border: selectedCategory === cat.value ? `1px solid ${cat.color}` : '1px solid var(--surface-low)',
                background: selectedCategory === cat.value ? cat.bg : 'white',
                color: selectedCategory === cat.value ? cat.color : 'var(--on-surface-variant)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                whiteSpace: 'nowrap'
              }}
            >
              {cat.icon}
              <span>{cat.value}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Expenses Table list */}
      {filteredExpenses.length === 0 ? (
        <Card style={{ padding: '4rem 2rem', textAlign: 'center' }}>
          <DollarSign size={48} style={{ color: 'var(--outline-variant)', margin: '0 auto 1.25rem' }} />
          <p style={{ fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>No Expenses Logged</p>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem', maxWidth: '340px', margin: '0 auto' }}>
            No expenses matched your query. Make sure they are correct or log a new operational cost above.
          </p>
        </Card>
      ) : (
        <div style={{
          background: 'white',
          borderRadius: '1rem',
          border: '1px solid rgba(0,0,0,0.05)',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--surface-low)', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                  <th style={{ padding: '1rem 1.25rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Date</th>
                  <th style={{ padding: '1rem 1.25rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Expense Item</th>
                  <th style={{ padding: '1rem 1.25rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Category</th>
                  <th style={{ padding: '1rem 1.25rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Notes</th>
                  <th style={{ padding: '1rem 1.25rem', fontWeight: 700, color: 'var(--on-surface-variant)', textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((exp, idx) => (
                  <tr 
                    key={exp.id} 
                    style={{ 
                      borderBottom: idx === filteredExpenses.length - 1 ? 'none' : '1px solid rgba(0,0,0,0.04)',
                      transition: 'background 200ms ease',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-low)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--on-surface)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar size={14} style={{ color: 'var(--outline)' }} />
                      <span>{formatDate(exp.date)}</span>
                    </td>
                    <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--on-surface)' }}>{exp.title}</td>
                    <td style={{ padding: '1rem 1.25rem' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '0.5rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        ...getCategoryStyle(exp.category)
                      }}>
                        {getCategoryIcon(exp.category)}
                        <span>{exp.category}</span>
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--on-surface-variant)', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {exp.notes || <span style={{ color: 'var(--outline)', fontStyle: 'italic' }}>None</span>}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', fontWeight: 800, color: '#7f1d1d', textAlign: 'right' }}>
                      {formatCurrency(exp.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Expense Modal */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.4)',
          backdropFilter: 'blur(4px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
          animation: 'fadeIn 200ms ease'
        }}>
          <form onSubmit={handleAddExpense} style={{
            background: 'white',
            borderRadius: '1.25rem',
            width: '100%',
            maxWidth: '480px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid rgba(0,0,0,0.05)',
            position: 'relative'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--on-surface)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <Plus size={20} style={{ color: 'var(--primary)' }} /> Record Operational Expense
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--outline)' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Inputs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.4rem' }}>
                  Expense Title
                </label>
                <input
                  required
                  className="form-input"
                  placeholder="e.g. Electrician visit or WiFi connection renewal"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.4rem' }}>
                    Category
                  </label>
                  <select
                    className="form-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={{ background: 'white' }}
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.value}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.4rem' }}>
                    Amount (INR)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    className="form-input"
                    placeholder="e.g. 2400"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.4rem' }}>
                    Date incurred
                  </label>
                  <input
                    required
                    type="date"
                    className="form-input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.4rem' }}>
                  Optional Description / Notes
                </label>
                <textarea
                  className="form-input"
                  placeholder="e.g. Bill paid via UPI for Room 304 repairs..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  style={{ minHeight: '60px', resize: 'vertical' }}
                />
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={loading}
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '0.5rem 1.25rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderRadius: '0.5rem',
                  background: 'var(--primary)',
                  color: 'white',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1
                }}
              >
                {loading ? 'Recording...' : 'Submit Entry'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Split Electricity Bill Modal */}
      {isSplitModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.4)',
          backdropFilter: 'blur(4px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
          animation: 'fadeIn 200ms ease'
        }}>
          <form onSubmit={handleSplitElectricity} style={{
            background: 'white',
            borderRadius: '1.25rem',
            width: '100%',
            maxWidth: '480px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid rgba(0,0,0,0.05)',
            position: 'relative'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--on-surface)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <Zap size={20} style={{ color: '#eab308' }} /> Split Electricity Bill
              </h3>
              <button
                type="button"
                onClick={() => setIsSplitModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--outline)' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Inputs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.4rem' }}>
                  Total Bill Amount (INR)
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  className="form-input"
                  placeholder="e.g. 5000"
                  value={splitAmount}
                  onChange={(e) => setSplitAmount(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.4rem' }}>
                  Billing Month & Year
                </label>
                <input
                  required
                  className="form-input"
                  placeholder="e.g. May 2026"
                  value={splitMonth}
                  onChange={(e) => setSplitMonth(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.4rem' }}>
                  Split Method
                </label>
                <select
                  className="form-input"
                  value={splitType}
                  onChange={(e) => setSplitType(e.target.value)}
                  style={{ background: 'white' }}
                >
                  <option value="student">Split Equally Among All Students</option>
                  <option value="room">Split Equally Among Occupied Rooms</option>
                </select>
                <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', marginTop: '0.4rem' }}>
                  {splitType === 'student' 
                    ? 'Splits the total bill amount equally among all active residents.' 
                    : 'Splits the bill equally among occupied rooms first, then divides each room\'s share equally among its occupants.'}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={splitting}
                onClick={() => setIsSplitModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={splitting}
                style={{
                  padding: '0.5rem 1.25rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderRadius: '0.5rem',
                  background: 'var(--primary)',
                  color: 'white',
                  border: 'none',
                  cursor: splitting ? 'not-allowed' : 'pointer',
                  opacity: splitting ? 0.7 : 1
                }}
              >
                {splitting ? 'Generating Split Dues...' : 'Execute Bill Split'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
