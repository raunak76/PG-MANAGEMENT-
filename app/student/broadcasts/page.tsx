'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  Megaphone, Bell, AlertTriangle, Flame, 
  CheckCheck, Inbox, ShieldAlert 
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Broadcast {
  id: string;
  title: string;
  message: string;
  priority: 'normal' | 'important' | 'emergency';
  createdAt: string;
  expiresAt: string | null;
  isRead: boolean;
  fineAmount: number;
}

export default function StudentBroadcastsPage() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBroadcasts();
  }, []);

  async function fetchBroadcasts() {
    setLoading(true);
    try {
      const res = await fetch('/api/student/broadcasts');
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

  async function markAsRead(id: string) {
    try {
      const res = await fetch('/api/student/broadcasts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ broadcastId: id }),
      });

      if (res.ok) {
        setBroadcasts(broadcasts.map(b => b.id === id ? { ...b, isRead: true } : b));
      }
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  }

  async function markAllAsRead() {
    const unreadList = broadcasts.filter(b => !b.isRead);
    if (unreadList.length === 0) return;

    try {
      await Promise.all(unreadList.map(b => 
        fetch('/api/student/broadcasts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ broadcastId: b.id }),
        })
      ));
      
      setBroadcasts(broadcasts.map(b => ({ ...b, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  }

  function getPriorityStyles(p: string) {
    switch (p) {
      case 'emergency':
        return { color: '#dc2626', bg: '#fee2e2', border: '1px solid #fca5a5', icon: <Flame size={18} /> };
      case 'important':
        return { color: '#d97706', bg: '#fef3c7', border: '1px solid #fcd34d', icon: <AlertTriangle size={18} /> };
      default:
        return { color: '#635983', bg: '#ede9fe', border: '1px solid #ddd6fe', icon: <Bell size={18} /> };
    }
  }

  const unreadCount = broadcasts.filter(b => !b.isRead).length;

  return (
    <div style={{ padding: '2rem', maxWidth: 850, margin: '0 auto' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <Megaphone size={26} style={{ color: 'var(--primary)' }} />
            PG Announcements
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Stay updated with notices, guidelines, and events from PG Administration.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button 
            onClick={markAllAsRead}
            variant="ghost"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.85rem',
              fontWeight: 700,
              color: 'var(--primary)',
              cursor: 'pointer',
              padding: '0.5rem 1rem',
              borderRadius: '0.75rem',
              border: '1px solid var(--outline-variant)'
            }}
          >
            <CheckCheck size={16} />
            Mark all read
          </Button>
        )}
      </div>

      {error && (
        <div style={{ padding: '1rem', background: '#fee2e2', color: '#b91c1c', borderRadius: '0.75rem', marginBottom: '1.5rem', fontWeight: 500 }}>
          {error}
        </div>
      )}

      {/* Main List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0' }}>
          <p style={{ color: 'var(--on-surface-variant)' }}>Loading announcements...</p>
        </div>
      ) : broadcasts.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <Inbox size={48} style={{ color: 'var(--outline-variant)', margin: '0 auto 1.25rem' }} />
            <p style={{ fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>No announcements</p>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', maxWidth: '350px', margin: '0 auto' }}>
              You are all caught up! Important messages from the warden or manager will appear here.
            </p>
          </div>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {broadcasts.map((b) => {
            const priorityStyle = getPriorityStyles(b.priority);
            
            return (
              <Card 
                key={b.id} 
                style={{ 
                  display: 'flex', 
                  gap: '1rem', 
                  padding: '1.5rem',
                  border: b.priority === 'emergency' ? '1.5px solid #dc2626' : undefined,
                  background: !b.isRead 
                    ? 'linear-gradient(135deg, var(--surface) 0%, rgba(99,89,131,0.03) 100%)' 
                    : 'var(--surface)',
                  position: 'relative'
                }}
              >
                {/* Priority Icon Shield */}
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '0.75rem',
                  background: priorityStyle.bg,
                  color: priorityStyle.color,
                  border: priorityStyle.border,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {priorityStyle.icon}
                </div>

                {/* Content */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: priorityStyle.color, letterSpacing: '0.05em' }}>
                      {b.priority}
                    </span>
                    
                    <span style={{ fontSize: '0.75rem', color: 'var(--outline)' }}>
                      {formatDate(b.createdAt)}
                    </span>

                    {!b.isRead && (
                      <span style={{
                        display: 'inline-flex',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: '#dc2626',
                        boxShadow: '0 0 8px #dc2626'
                      }} title="Unread Notice" />
                    )}
                  </div>

                  <h3 style={{ 
                    fontSize: '1.15rem', 
                    fontWeight: 800, 
                    color: 'var(--on-surface)',
                    letterSpacing: '-0.02em'
                  }}>
                    {b.title}
                  </h3>

                  <p style={{ 
                    color: 'var(--on-surface-variant)', 
                    fontSize: '0.9rem', 
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap'
                  }}>
                    {b.message}
                  </p>

                  {/* Expiry / Deadline Info */}
                  {b.expiresAt && (
                    <div style={{
                      fontSize: '0.75rem',
                      color: new Date() > new Date(b.expiresAt) ? '#dc2626' : 'var(--on-surface-variant)',
                      marginTop: '0.25rem',
                      fontWeight: new Date() > new Date(b.expiresAt) ? 700 : 'normal'
                    }}>
                      Deadline: {formatDate(b.expiresAt)} {new Date() > new Date(b.expiresAt) && '(Expired - Late penalty may apply)'}
                    </div>
                  )}

                  {/* Fine Details */}
                  {b.fineAmount > 0 && (
                    b.isRead ? (
                      <span style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.5rem' }}>
                        ✓ Acknowledged (Fine of ₹{b.fineAmount} processed)
                      </span>
                    ) : (
                      <div style={{
                        marginTop: '0.75rem',
                        padding: '0.75rem',
                        background: 'rgba(220, 38, 38, 0.05)',
                        border: '1px solid rgba(220, 38, 38, 0.15)',
                        borderRadius: '0.5rem',
                        color: '#dc2626',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        maxWidth: '450px'
                      }}>
                        🚨 Action Required: A ₹{b.fineAmount} fine is associated with this notice. Acknowledging will add this to your dues list.
                      </div>
                    )
                  )}
                </div>

                {/* Mark as read / Acknowledge button if unread */}
                {!b.isRead && (
                  <button 
                    onClick={() => markAsRead(b.id)}
                    style={{
                      position: 'absolute',
                      right: '1.25rem',
                      top: '1.25rem',
                      background: b.fineAmount > 0 ? '#dc2626' : 'transparent',
                      border: 'none',
                      color: b.fineAmount > 0 ? 'white' : 'var(--primary)',
                      padding: b.fineAmount > 0 ? '0.4rem 0.8rem' : '0',
                      borderRadius: b.fineAmount > 0 ? '0.5rem' : '0',
                      cursor: 'pointer',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      boxShadow: b.fineAmount > 0 ? '0 2px 6px rgba(220,38,38,0.2)' : 'none'
                    }}
                    onMouseOver={(e) => {
                      if (b.fineAmount > 0) {
                        e.currentTarget.style.opacity = '0.9';
                      } else {
                        e.currentTarget.style.textDecoration = 'underline';
                      }
                    }}
                    onMouseOut={(e) => {
                      if (b.fineAmount > 0) {
                        e.currentTarget.style.opacity = '1';
                      } else {
                        e.currentTarget.style.textDecoration = 'none';
                      }
                    }}
                  >
                    {b.fineAmount > 0 ? 'Acknowledge & Pay Fine' : 'Mark as Read'}
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      )}

    </div>
  );
}
