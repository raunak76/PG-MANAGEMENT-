'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { 
  Megaphone, Bell, AlertTriangle, Flame, 
  ArrowRight, Inbox, Eye 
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

export function StudentAnnouncements() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBroadcasts();
  }, []);

  async function fetchBroadcasts() {
    try {
      const res = await fetch('/api/student/broadcasts');
      if (res.ok) {
        const data = await res.json();
        setBroadcasts(data);
      }
    } catch (err) {
      console.error('Failed to load announcements:', err);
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

  const unreadCount = broadcasts.filter(b => !b.isRead).length;
  const topBroadcasts = broadcasts.slice(0, 3); // show latest 3

  function getPriorityStyles(p: string) {
    switch (p) {
      case 'emergency':
        return { color: '#dc2626', bg: '#fee2e2', border: '1px solid #fca5a5', icon: <Flame size={16} /> };
      case 'important':
        return { color: '#d97706', bg: '#fef3c7', border: '1px solid #fcd34d', icon: <AlertTriangle size={16} /> };
      default:
        return { color: '#635983', bg: '#ede9fe', border: '1px solid #ddd6fe', icon: <Bell size={16} /> };
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', gridColumn: 'span 2' }}>
      
      {/* Dynamic Unread Banner Alert */}
      {!loading && unreadCount > 0 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.85rem 1.25rem',
          background: 'linear-gradient(135deg, #2d1569 0%, #1a0a3d 100%)',
          color: 'white',
          borderRadius: '1rem',
          boxShadow: '0 4px 12px rgba(45,21,105,0.2)',
          animation: 'fadeIn 200ms ease-out',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 800
            }}>
              {unreadCount}
            </div>
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 700 }}>New Announcements Available</p>
              <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)' }}>Warden posted urgent updates. Please check them immediately.</p>
            </div>
          </div>
          <Link 
            href="/student/broadcasts"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              color: '#d8cafc',
              textDecoration: 'none',
              padding: '0.35rem 0.75rem',
              background: 'rgba(255,255,255,0.08)',
              borderRadius: '0.5rem'
            }}
          >
            View all
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* Main Card */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Megaphone size={20} style={{ color: 'var(--primary)' }} />
            <CardTitle>Latest Announcements</CardTitle>
          </div>
          <Link 
            href="/student/broadcasts"
            style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          >
            All broadcasts
            <ArrowRight size={13} />
          </Link>
        </CardHeader>

        {loading ? (
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', padding: '1rem' }}>Loading updates...</p>
        ) : topBroadcasts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <Inbox size={36} style={{ color: 'var(--outline-variant)', margin: '0 auto 0.5rem' }} />
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem' }}>No active broadcasts today</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {topBroadcasts.map((b) => {
              const style = getPriorityStyles(b.priority);
              
              return (
                <div 
                  key={b.id} 
                  style={{ 
                    display: 'flex', 
                    gap: '0.75rem', 
                    padding: '0.85rem', 
                    background: 'var(--surface-low)', 
                    borderRadius: '0.75rem',
                    border: b.priority === 'emergency' ? '1px solid rgba(220,38,38,0.2)' : undefined,
                    position: 'relative'
                  }}
                >
                  {/* Status Indicator circle icon */}
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '0.5rem',
                    background: style.bg,
                    color: style.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {style.icon}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', color: style.color, letterSpacing: '0.05em' }}>
                        {b.priority}
                      </span>
                      {b.fineAmount > 0 && (
                        <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#dc2626', background: 'rgba(220, 38, 38, 0.08)', padding: '0.1rem 0.35rem', borderRadius: '0.25rem', border: '1px solid rgba(220, 38, 38, 0.15)' }}>
                          Fine: ₹{b.fineAmount}
                        </span>
                      )}
                      <span style={{ fontSize: '0.65rem', color: 'var(--outline)' }}>
                        {formatDate(b.createdAt)}
                      </span>
                      {b.expiresAt && (
                        <span style={{ fontSize: '0.65rem', color: new Date() > new Date(b.expiresAt) ? '#dc2626' : 'var(--outline)', fontWeight: new Date() > new Date(b.expiresAt) ? 700 : 'normal' }}>
                          Due: {formatDate(b.expiresAt)}
                        </span>
                      )}
                      {!b.isRead && (
                        <span style={{
                          display: 'inline-flex',
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          background: '#dc2626',
                        }} />
                      )}
                    </div>
                    <p style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--on-surface)', marginTop: '0.15rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {b.title}
                    </p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>
                      {b.message}
                    </p>
                    {b.fineAmount > 0 && !b.isRead && (
                      <p style={{ fontSize: '0.75rem', color: '#dc2626', fontWeight: 600, marginTop: '0.25rem' }}>
                        🚨 Acknowledging will charge ₹{b.fineAmount} fine.
                      </p>
                    )}
                  </div>

                  {/* Mark read toggle action inside dashboard */}
                  {!b.isRead && (
                    <button 
                      onClick={() => markAsRead(b.id)}
                      style={{
                        alignSelf: 'center',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--primary)',
                        cursor: 'pointer',
                        padding: '0.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="Mark as read"
                    >
                      <Eye size={16} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
