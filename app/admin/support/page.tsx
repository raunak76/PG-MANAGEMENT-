'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  Sparkles, PhoneCall, Mail, MessageSquare, AlertCircle, 
  HelpCircle, ShieldCheck, Clock, Send, CheckCircle, Loader2
} from 'lucide-react';
import { SubscriptionLock } from '@/components/admin/SubscriptionLock';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  message: string;
  status: string;
  createdAt: string;
}

export default function AdminSupportPage() {
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  // Form states
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('billing');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchSupportStatus();
  }, []);

  async function fetchSupportStatus() {
    setLoading(true);
    try {
      // Direct subscription check for Support lock
      const res = await fetch('/api/admin/branding'); // Branding is gated to premium, so we can use it to verify premium status
      if (res.status === 403) {
        setIsLocked(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        setIsLocked(false);
        // Pre-fill mock history
        setTickets([
          { id: 't1', subject: 'Custom Branding Logo upload issues', category: 'portal', message: 'I tried to upload my SVG logo and it is failing to load on the student portal.', status: 'resolved', createdAt: new Date(Date.now() - 86400000 * 3).toISOString() },
          { id: 't2', subject: 'WhatsApp Gateway credits query', category: 'billing', message: 'Are the WhatsApp API messages included in the ₹599 fee or charged separately?', status: 'open', createdAt: new Date(Date.now() - 3600000).toISOString() },
        ]);
      } else {
        setError('Failed to resolve support channel authorizations.');
      }
    } catch (err) {
      setError('Connection failed. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !message) return;
    setIsSubmitting(true);

    // Simulate database write & ticket creation
    setTimeout(() => {
      const newTicket: SupportTicket = {
        id: `t${tickets.length + 1}`,
        subject,
        category,
        message,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setTickets(prev => [newTicket, ...prev]);
      toast.success('Priority ticket successfully raised! Your Dedicated Support Manager will contact you shortly.');
      setSubject('');
      setMessage('');
      setIsSubmitting(false);
    }, 800);
  };

  if (isLocked) {
    return (
      <SubscriptionLock
        featureName="Priority Technical Support"
        requiredPlan="Premium Plan"
        description="Access dedicated account managers, a premium helpline hotline, and 15-minute response SLA tickets to keep your hostel operations seamless."
      />
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: '#0060ad' }} />
        <p style={{ color: 'var(--on-surface-variant)', fontWeight: 500 }}>Establishing secure support tunnel...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
          <AlertCircle size={32} color="#dc2626" />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'var(--on-surface)' }}>Failed to Load Support Portal</h2>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.95rem', marginBottom: '1.5rem' }}>{error}</p>
        <Button onClick={fetchSupportStatus} style={{ background: '#0060ad', color: '#fff', fontWeight: 600 }}>Retry connection</Button>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1200px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Title Header Banner */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, background: 'linear-gradient(135deg, #fbbf24, #d97706)', color: '#111827', padding: '0.15rem 0.5rem', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.2' }}>
              <Sparkles size={10} /> VIP Priority
            </span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <PhoneCall size={32} style={{ color: '#0060ad' }} />
            Priority Tech Support
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Premium SLA-backed customer assistance. Submit immediate tickets or dial our VIP helpline.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2.5rem', alignItems: 'start' }}>
        
        {/* Left Column: Raise Ticket */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <Card style={{ padding: '1.75rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)', marginBottom: '1.25rem' }}>Open Support Case</h3>

            <form onSubmit={handleSubmitTicket} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Category */}
              <div>
                <label className="form-label">Issue Category</label>
                <select
                  className="form-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="billing">Subscription Billing & Payments</option>
                  <option value="sms">WhatsApp / SMS Reminders Dispatch</option>
                  <option value="qr">UPI Configs & QR Verification</option>
                  <option value="portal">Student Portal white-labeling</option>
                  <option value="other">General technical queries</option>
                </select>
              </div>

              {/* Subject */}
              <div>
                <label className="form-label">Subject</label>
                <input
                  type="text"
                  placeholder="e.g. Gate pass triggers not firing..."
                  className="form-input"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>

              {/* Message */}
              <div>
                <label className="form-label">Elaborate Details</label>
                <textarea
                  placeholder="Describe your issue or custom feature request in detail..."
                  className="form-input"
                  style={{ minHeight: '120px', resize: 'vertical' }}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                style={{
                  background: 'linear-gradient(135deg, #0060ad, #007dd1)',
                  color: 'white',
                  fontWeight: 700,
                  padding: '0.75rem',
                  borderRadius: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer',
                  marginTop: '0.5rem'
                }}
              >
                <Send size={16} />
                {isSubmitting ? 'Raising VIP ticket...' : 'Raise Ticket Now'}
              </Button>

            </form>
          </Card>

          {/* Ticket history */}
          <Card style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--on-surface)', marginBottom: '1rem' }}>Ticket Logs</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {tickets.map((t) => (
                <div key={t.id} style={{ padding: '1rem', borderRadius: '0.75rem', border: '1px solid var(--outline-variant)', background: 'var(--surface-low)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div style={{ fontWeight: 800, color: 'white', fontSize: '0.85rem' }}>{t.subject}</div>
                    <span style={{
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '0.1rem 0.4rem',
                      borderRadius: '4px',
                      color: t.status === 'resolved' ? '#10b981' : '#f59e0b',
                      background: t.status === 'resolved' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
                    }}>
                      {t.status}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.65)', marginTop: '0.35rem', lineHeight: 1.4 }}>
                    {t.message}
                  </p>
                  <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={10} />
                    {formatDate(t.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          </Card>

        </div>

        {/* Right Column: Direct Hotlines */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <Card style={{ padding: '1.75rem', background: 'linear-gradient(135deg, #1e293b, #0f172a)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'white', marginBottom: '0.25rem' }}>VIP Hotline Channels</h3>
            <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', marginBottom: '1.5rem' }}>Instant premium access. Average resolution is under 1 hour.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Telephone */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: '12px', background: 'rgba(0, 96, 173, 0.1)', border: '1px solid rgba(0, 96, 173, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0060ad', flexShrink: 0 }}>
                  <PhoneCall size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>Landlord Dedicated Hotline</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'white', marginTop: '0.15rem' }}>+91 99887 76655</div>
                </div>
              </div>

              {/* Email */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981', flexShrink: 0 }}>
                  <Mail size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>Escalations Account Manager</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'white', marginTop: '0.15rem' }}>premium-support@pgable.com</div>
                </div>
              </div>

              {/* Live Chat */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: '12px', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6', flexShrink: 0 }}>
                  <MessageSquare size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>WhatsApp Instant Support</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'white', marginTop: '0.15rem' }}>WhatsApp Chat Enabled</div>
                </div>
              </div>

            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', marginTop: '1.5rem', paddingTop: '1.25rem', display: 'flex', gap: '0.5rem' }}>
              <HelpCircle size={16} style={{ color: '#0060ad', flexShrink: 0, marginTop: '0.1rem' }} />
              <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', lineHeight: 1.4 }}>
                VIP Hotline is active Mon-Sat 9 AM to 8 PM IST. Out-of-hours cases can be raised via ticket and will be routed to on-call infrastructure engineers.
              </p>
            </div>
          </Card>

        </div>

      </div>

    </div>
  );
}
