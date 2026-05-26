'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Send } from 'lucide-react';
import Link from 'next/link';

const categories = ['maintenance', 'food', 'security', 'other'];
const priorities = ['low', 'medium', 'high'];

export default function NewComplaintPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'other',
    priority: 'low',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/student/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (!res.ok) throw new Error('Failed to submit complaint');

      toast.success('Complaint submitted successfully!');
      router.push('/student/complaints');
    } catch {
      toast.error('Failed to submit complaint. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: 700 }}>
      <Link href="/student/complaints" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--on-surface-variant)', textDecoration: 'none', fontSize: '0.875rem', marginBottom: '1.5rem', fontWeight: 600 }}>
        <ArrowLeft size={16} /> Back to Complaints
      </Link>

      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>New Complaint</h1>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>Describe your issue and we'll address it promptly</p>
      </div>

      <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: '1.5rem', padding: '2rem', boxShadow: 'var(--shadow-card)', border: '1px solid rgba(172,179,183,0.15)' }}>
        {/* Title */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label className="form-label">Complaint Title *</label>
          <input
            className="form-input"
            type="text"
            placeholder="Brief description of the issue..."
            value={form.title}
            onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))}
            required
          />
        </div>

        {/* Category & Priority row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <label className="form-label">Category</label>
            <select
              className="form-input"
              value={form.category}
              onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))}
              style={{ appearance: 'none', cursor: 'pointer' }}
            >
              {categories.map(c => (
                <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Priority</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {priorities.map((p) => {
                const colors = { low: '#596064', medium: '#b45309', high: '#a83836' };
                const bgs = { low: '#f0f4f7', medium: '#fef3c7', high: '#fee2e2' };
                const isSelected = form.priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, priority: p }))}
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      borderRadius: '0.75rem',
                      border: isSelected ? `2px solid ${colors[p as keyof typeof colors]}` : '2px solid transparent',
                      background: isSelected ? bgs[p as keyof typeof bgs] : 'var(--surface-container)',
                      color: isSelected ? colors[p as keyof typeof colors] : 'var(--on-surface-variant)',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                      transition: 'all 150ms ease',
                    }}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Description */}
        <div style={{ marginBottom: '2rem' }}>
          <label className="form-label">Description *</label>
          <textarea
            className="form-input"
            rows={5}
            placeholder="Provide detailed information about the issue. Include location, time, and any other relevant details..."
            value={form.description}
            onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
            required
            style={{ resize: 'vertical', minHeight: 120 }}
          />
        </div>

        {/* Category info */}
        <div style={{ padding: '0.875rem 1rem', background: 'var(--surface-low)', borderRadius: '0.875rem', marginBottom: '1.5rem', fontSize: '0.85rem', color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>
          💡 <strong>Tip:</strong> Be as specific as possible. Include the room number, time of occurrence, and any photos if available. This helps us resolve your issue faster.
        </div>

        {/* Submit */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <Link href="/student/complaints">
            <Button type="button" variant="ghost">Cancel</Button>
          </Link>
          <Button type="submit" loading={loading}>
            <Send size={16} /> Submit Complaint
          </Button>
        </div>
      </form>
    </div>
  );
}
