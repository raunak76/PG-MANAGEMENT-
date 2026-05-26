'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { 
  Megaphone, Plus, Edit2, Trash2, Calendar, 
  AlertTriangle, Flame, Bell, Check, X, ShieldAlert 
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { SubscriptionLock } from '@/components/admin/SubscriptionLock';

interface Broadcast {
  id: string;
  title: string;
  message: string;
  priority: 'normal' | 'important' | 'emergency';
  createdAt: string;
  expiresAt: string | null;
  isActive: boolean;
  fineAmount: number;
}

export default function AdminBroadcastsPage() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  // Form Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingBroadcast, setEditingBroadcast] = useState<Broadcast | null>(null);
  
  // Form Fields State
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<'normal' | 'important' | 'emergency'>('normal');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [fineAmount, setFineAmount] = useState('0');

  // Loading inside modal
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchBroadcasts();
  }, []);

  async function fetchBroadcasts() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/broadcasts');
      if (res.status === 403) {
        setIsLocked(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setBroadcasts(data);
      } else {
        setError('Failed to fetch announcements.');
      }
    } catch (err) {
      setError('Network error. Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  }

  function handleOpenCreate() {
    setEditingBroadcast(null);
    setTitle('');
    setMessage('');
    setPriority('normal');
    setExpiresAt('');
    setIsActive(true);
    setFineAmount('0');
    setShowModal(true);
  }

  function handleOpenEdit(b: Broadcast) {
    setEditingBroadcast(b);
    setTitle(b.title);
    setMessage(b.message);
    setPriority(b.priority);
    setExpiresAt(b.expiresAt ? b.expiresAt.substring(0, 10) : '');
    setIsActive(b.isActive);
    setFineAmount(String(b.fineAmount || 0));
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormLoading(true);
    
    const payload = {
      title,
      message,
      priority,
      expiresAt: expiresAt || null,
      isActive,
      fineAmount: Number(fineAmount) || 0,
    };

    const url = editingBroadcast 
      ? `/api/admin/broadcasts/${editingBroadcast.id}`
      : '/api/admin/broadcasts';
    
    const method = editingBroadcast ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowModal(false);
        fetchBroadcasts();
      } else {
        const data = await res.json();
        alert(`Error: ${data.error || 'Failed to save announcement'}`);
      }
    } catch (err) {
      alert('Network error. Failed to connect to server.');
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this broadcast? This action is permanent.')) return;

    try {
      const res = await fetch(`/api/admin/broadcasts/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setBroadcasts(broadcasts.filter(b => b.id !== id));
      } else {
        alert('Failed to delete broadcast.');
      }
    } catch (err) {
      alert('Network error. Failed to connect.');
    }
  }

  function getPriorityStyles(p: string) {
    switch (p) {
      case 'emergency':
        return { color: '#dc2626', bg: '#fee2e2', border: '1px solid #fca5a5', icon: <Flame size={16} /> };
      case 'important':
        return { color: '#d97706', bg: '#fef3c7', border: '1px solid #fcd34d', icon: <AlertTriangle size={16} /> };
      default:
        return { color: '#0d9488', bg: '#ccfbf1', border: '1px solid #99f6e4', icon: <Bell size={16} /> };
    }
  }

  if (isLocked) {
    return (
      <SubscriptionLock
        featureName="Broadcast Announcements"
        requiredPlan="Pro / Premium"
        description="The broadcast announcement system allows you to send instant notifications, critical alerts, and penalty fines directly to all student portals."
      />
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-[1100px] w-full mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <Megaphone size={28} style={{ color: '#0060ad' }} />
            Broadcast & Announcements
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Manage important alerts, schedules, and general bulletins sent to all residents.
          </p>
        </div>

        <Button 
          onClick={handleOpenCreate}
          style={{
            background: 'linear-gradient(135deg, #0060ad, #0076db)',
            color: '#ffffff',
            fontWeight: 700,
            padding: '0.625rem 1.25rem',
            borderRadius: '0.75rem',
            boxShadow: '0 4px 12px rgba(0, 96, 173, 0.25)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'all 200ms ease',
            cursor: 'pointer',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 96, 173, 0.35)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = 'none';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 96, 173, 0.25)';
          }}
        >
          <Plus size={18} />
          Create Broadcast
        </Button>
      </div>

      {error && (
        <div style={{ padding: '1rem', background: '#fee2e2', color: '#b91c1c', borderRadius: '0.75rem', marginBottom: '1.5rem', fontWeight: 500 }}>
          {error}
        </div>
      )}

      {/* Main List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0' }}>
          <p style={{ color: 'var(--on-surface-variant)' }}>Loading announcements...</p>
        </div>
      ) : broadcasts.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <Megaphone size={48} style={{ color: 'var(--outline-variant)', margin: '0 auto 1.25rem' }} />
            <p style={{ fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>No announcements posted yet</p>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto' }}>
              Broadcast messages appear instantly on the student portal and dashboard when published.
            </p>
          </div>
        </Card>
      ) : (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          {broadcasts.map((b) => {
            const priorityStyle = getPriorityStyles(b.priority);
            const isExpired = b.expiresAt ? new Date(b.expiresAt) < new Date() : false;
            
            return (
              <Card key={b.id} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', border: b.priority === 'emergency' ? '1px solid rgba(220,38,38,0.2)' : undefined, background: b.priority === 'emergency' ? 'rgba(220,38,38,0.02)' : undefined }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                  
                  {/* Left content details */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.25rem 0.625rem',
                        borderRadius: '0.5rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: priorityStyle.color,
                        background: priorityStyle.bg,
                        border: priorityStyle.border,
                      }}>
                        {priorityStyle.icon}
                        {b.priority}
                      </span>
                      
                      {!b.isActive && (
                        <Badge variant="maintenance">Draft/Inactive</Badge>
                      )}
                      {isExpired && (
                        <Badge variant="pending">Expired</Badge>
                      )}
                      {b.fineAmount > 0 && (
                        <Badge variant="rejected" style={{ background: 'rgba(220, 38, 38, 0.1)', color: '#dc2626', border: '1px solid rgba(220, 38, 38, 0.2)' }}>
                          Fine: ₹{b.fineAmount}
                        </Badge>
                      )}
                      
                      <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>
                        Posted {formatDate(b.createdAt)}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.01em' }}>
                      {b.title}
                    </h3>
                    
                    <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                      {b.message}
                    </p>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <button 
                      onClick={() => handleOpenEdit(b)}
                      style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--outline-variant)', background: 'var(--surface)', cursor: 'pointer', color: 'var(--on-surface-variant)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Edit announcement"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(b.id)}
                      style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #fecaca', background: 'var(--surface)', cursor: 'pointer', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Delete announcement"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Expiry detail footer if available */}
                {b.expiresAt && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: isExpired ? '#dc2626' : 'var(--outline)', borderTop: '1px solid var(--surface-low)', paddingTop: '0.75rem' }}>
                    <Calendar size={13} />
                    <span>Expires on: {formatDate(b.expiresAt)}</span>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* CREATE/EDIT DIALOG MODAL */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(6px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: '1.5rem', width: '550px', maxWidth: '100%', color: 'var(--on-surface)', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', border: '1px solid rgba(172,179,183,0.2)', overflowY: 'auto', maxHeight: '90vh' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{editingBroadcast ? 'Edit Announcement' : 'New Broadcast Message'}</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>Send immediate alerts or weekly bulletins to all PG residents.</p>
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--outline)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Announcement Title</label>
                <input 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="e.g. Mess Menu Change / Security Notice"
                  className="form-input"
                  style={{ width: '100%', padding: '0.625rem 0.85rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface-low)', color: 'var(--on-surface)' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Message Content</label>
                <textarea 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={4}
                  placeholder="Type the message details here..."
                  className="form-input"
                  style={{ width: '100%', padding: '0.625rem 0.85rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface-low)', color: 'var(--on-surface)', resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Priority Level</label>
                  <select 
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    style={{ padding: '0.625rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface)', fontSize: '0.875rem' }}
                  >
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Expiry Date</label>
                    <span style={{ fontSize: '0.7rem', color: 'var(--outline)' }}>Optional</span>
                  </div>
                  <input 
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    style={{ padding: '0.55rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface)', fontSize: '0.875rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Fine Amount (₹)</label>
                  <span style={{ fontSize: '0.7rem', color: 'var(--outline)' }}>Optional - penalty for failure to read/acknowledge</span>
                </div>
                <input 
                  type="number"
                  min="0"
                  value={fineAmount}
                  onChange={(e) => setFineAmount(e.target.value)}
                  placeholder="e.g. 500"
                  style={{ width: '100%', padding: '0.625rem 0.85rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface-low)', color: 'var(--on-surface)' }}
                />
              </div>

              {/* Status active checkbox */}
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.5rem 0' }}>
                <input 
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: '#0060ad' }}
                />
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Active (Publish immediately)</span>
              </label>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setShowModal(false)}
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '0.75rem', fontWeight: 700, border: '1px solid var(--outline-variant)' }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  loading={formLoading}
                  style={{
                    flex: 1,
                    background: 'linear-gradient(135deg, #0060ad, #0076db)',
                    color: '#ffffff',
                    fontWeight: 700,
                    padding: '0.75rem',
                    borderRadius: '0.75rem',
                    border: 'none',
                    boxShadow: '0 4px 12px rgba(0, 96, 173, 0.25)',
                    transition: 'all 200ms ease',
                    cursor: 'pointer',
                  }}
                >
                  {formLoading ? 'Saving...' : editingBroadcast ? 'Save Changes' : 'Publish Broadcast'}
                </Button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
