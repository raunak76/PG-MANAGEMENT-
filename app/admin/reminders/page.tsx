'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  Bell, Sparkles, MessageSquare, Mail, MessageCircle, 
  Settings, Clock, History, Send, AlertTriangle, CheckCircle, 
  Trash2, Plus, Info, Loader2, Save, SendHorizontal
} from 'lucide-react';
import { SubscriptionLock } from '@/components/admin/SubscriptionLock';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

interface PendingReminder {
  id: string; // payment id
  studentId: string;
  studentName: string;
  email: string;
  phone: string;
  roomNumber: string;
  amount: number;
  month: string;
  dueDate: string | null;
}

interface ReminderLog {
  id: string;
  studentName: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface ReminderConfig {
  whatsappEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  triggers: { daysBefore: number; enabled: boolean }[];
  templates: {
    whatsapp: string;
    email: string;
    sms: string;
  };
}

export default function AdminRemindersPage() {
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'queue' | 'settings' | 'history'>('queue');

  const [queue, setQueue] = useState<PendingReminder[]>([]);
  const [history, setHistory] = useState<ReminderLog[]>([]);
  const [config, setConfig] = useState<ReminderConfig | null>(null);

  // Form states for settings
  const [whatsappEnabled, setWhatsappEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [whatsappTemplate, setWhatsappTemplate] = useState('');
  const [emailTemplate, setEmailTemplate] = useState('');
  const [smsTemplate, setSmsTemplate] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Direct trigger modal
  const [selectedStudent, setSelectedStudent] = useState<PendingReminder | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<'whatsapp' | 'email' | 'sms'>('whatsapp');
  const [customMsg, setCustomMsg] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    fetchRemindersData();
  }, []);

  async function fetchRemindersData() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reminders');
      if (res.status === 403) {
        setIsLocked(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setQueue(data.pendingQueue);
        setHistory(data.history);
        setConfig(data.config);

        // Populate form states
        setWhatsappEnabled(data.config.whatsappEnabled);
        setEmailEnabled(data.config.emailEnabled);
        setSmsEnabled(data.config.smsEnabled);
        setWhatsappTemplate(data.config.templates.whatsapp);
        setEmailTemplate(data.config.templates.email);
        setSmsTemplate(data.config.templates.sms);
        setError(null);
      } else {
        setError('Failed to fetch reminders dataset.');
      }
    } catch (err) {
      setError('Connection issues. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // Parse template with dynamic variables
  const formatTemplate = (template: string, student: PendingReminder) => {
    return template
      .replace(/{student_name}/g, student.studentName)
      .replace(/{due_amount}/g, student.amount.toString())
      .replace(/{month}/g, student.month)
      .replace(/{due_date}/g, student.dueDate ? formatDate(student.dueDate) : 'Due Date')
      .replace(/{payment_link}/g, `https://pgable.com/pay/${student.id}`);
  };

  const handleOpenSendModal = (student: PendingReminder) => {
    setSelectedStudent(student);
    setSelectedChannel('whatsapp');
    // Pre-populate with default config template
    if (config) {
      setCustomMsg(formatTemplate(config.templates.whatsapp, student));
    }
  };

  // Trigger preview when channel updates
  useEffect(() => {
    if (selectedStudent && config) {
      if (selectedChannel === 'whatsapp') {
        setCustomMsg(formatTemplate(config.templates.whatsapp, selectedStudent));
      } else if (selectedChannel === 'email') {
        setCustomMsg(formatTemplate(config.templates.email, selectedStudent));
      } else if (selectedChannel === 'sms') {
        setCustomMsg(formatTemplate(config.templates.sms, selectedStudent));
      }
    }
  }, [selectedChannel, selectedStudent, config]);

  const handleSendReminder = async () => {
    if (!selectedStudent) return;
    setIsSending(true);

    try {
      const res = await fetch('/api/admin/reminders/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: selectedStudent.studentId,
          paymentId: selectedStudent.id,
          title: selectedChannel === 'whatsapp' ? 'Rent Due Alert (WhatsApp)' : selectedChannel === 'email' ? 'Official Payment Reminder' : 'Rent Overdue SMS',
          message: customMsg,
          channel: selectedChannel,
        })
      });

      if (!res.ok) {
        throw new Error('Failed to dispatch alert');
      }

      const payload = await res.json();
      toast.success(payload.message || 'Notification successfully dispatched!');
      
      // Prepend to history log list
      if (payload.log) {
        setHistory(prev => [payload.log, ...prev]);
      }
      setSelectedStudent(null);
    } catch (error) {
      toast.error('Failed to trigger alert. Please review server gateways.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setIsSaving(true);

    const updatedConfig: ReminderConfig = {
      whatsappEnabled,
      emailEnabled,
      smsEnabled,
      triggers: config.triggers,
      templates: {
        whatsapp: whatsappTemplate,
        email: emailTemplate,
        sms: smsTemplate,
      }
    };

    try {
      const res = await fetch('/api/admin/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedConfig),
      });

      if (res.ok) {
        setConfig(updatedConfig);
        toast.success('Automation rule configurations and reminder templates saved successfully!');
      } else {
        toast.error('Failed to save configurations.');
      }
    } catch (err) {
      toast.error('Network error saving templates.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLocked) {
    return (
      <SubscriptionLock
        featureName="Automated Communications & Reminders"
        requiredPlan="Premium Plan"
        description="Integrate SMS, WhatsApp Alerts, automated billing invoices, and schedule recurrent payment notifications to lower outstanding defaulters by 70%."
      />
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: '#0060ad' }} />
        <p style={{ color: 'var(--on-surface-variant)', fontWeight: 500 }}>Loading reminder settings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
          <AlertTriangle size={32} color="#dc2626" />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'var(--on-surface)' }}>Failed to Load Gateway Configurations</h2>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.95rem', marginBottom: '1.5rem' }}>{error}</p>
        <Button onClick={fetchRemindersData} style={{ background: '#0060ad', color: '#fff', fontWeight: 600 }}>Retry connection</Button>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1200px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Title Header Banner */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, background: 'linear-gradient(135deg, #fbbf24, #d97706)', color: '#111827', padding: '0.15rem 0.5rem', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
              <Sparkles size={10} /> Premium ERP
            </span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Bell size={32} style={{ color: '#0060ad' }} />
            Automated Reminders Gateway
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Configure automatic due date alerts, customize outreach templates, and manual dispatch notices.
          </p>
        </div>

        {/* Tab Selection */}
        <div style={{ display: 'flex', background: 'var(--surface-low)', padding: '0.35rem', borderRadius: '0.75rem', border: '1px solid var(--outline-variant)', gap: '0.25rem' }}>
          <button
            onClick={() => setActiveTab('queue')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: activeTab === 'queue' ? 'var(--surface)' : 'transparent',
              color: activeTab === 'queue' ? 'var(--primary)' : 'var(--on-surface-variant)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: activeTab === 'queue' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            <Clock size={16} />
            Alert Queue ({queue.length})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: activeTab === 'settings' ? 'var(--surface)' : 'transparent',
              color: activeTab === 'settings' ? 'var(--primary)' : 'var(--on-surface-variant)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: activeTab === 'settings' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            <Settings size={16} />
            Templates & Scheduler
          </button>
          <button
            onClick={() => setActiveTab('history')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: activeTab === 'history' ? 'var(--surface)' : 'transparent',
              color: activeTab === 'history' ? 'var(--primary)' : 'var(--on-surface-variant)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: activeTab === 'history' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            <History size={16} />
            Sent History
          </button>
        </div>
      </div>

      {/* Tab: Alert Queue */}
      {activeTab === 'queue' && (
        <Card style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)' }}>Defaulters & Pending Receivables Queue</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem' }}>Manual gateway triggers to contact tenants with outstanding payments.</p>
            </div>
          </div>

          {queue.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--on-surface-variant)' }}>
              <CheckCircle size={48} style={{ color: '#10b981', margin: '0 auto 1rem' }} />
              <p style={{ fontWeight: 800, color: 'var(--on-surface)' }}>All Clear!</p>
              <p style={{ fontSize: '0.85rem' }}>No student payment is currently pending verification or outstanding.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Student</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Room</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Month</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Pending Dues</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Due Date</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Outreach Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((item, idx) => (
                    <tr key={item.id} style={{ borderBottom: idx < queue.length - 1 ? '1px solid rgba(255,255,255,0.04)' : undefined, fontSize: '0.875rem' }}>
                      <td style={{ padding: '1rem' }}>
                        <div>
                          <p style={{ fontWeight: 700, color: 'white' }}>{item.studentName}</p>
                          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.45)' }}>{item.phone} | {item.email}</p>
                        </div>
                      </td>
                      <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--primary)' }}>Room {item.roomNumber}</td>
                      <td style={{ padding: '1rem', color: 'rgba(255,255,255,0.7)' }}>{item.month}</td>
                      <td style={{ padding: '1rem', fontWeight: 800 }}>₹{item.amount.toLocaleString()}</td>
                      <td style={{ padding: '1rem', color: item.dueDate && new Date(item.dueDate) < new Date() ? '#ef4444' : 'rgba(255,255,255,0.6)', fontWeight: item.dueDate && new Date(item.dueDate) < new Date() ? 700 : 400 }}>
                        {item.dueDate ? formatDate(item.dueDate) : 'N/A'} {item.dueDate && new Date(item.dueDate) < new Date() && '(Overdue)'}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'right' }}>
                        <Button
                          onClick={() => handleOpenSendModal(item)}
                          style={{
                            background: '#0060ad',
                            color: 'white',
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            padding: '0.45rem 1rem',
                            borderRadius: '0.5rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            cursor: 'pointer'
                          }}
                        >
                          <Send size={12} />
                          Dispatch Reminder
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab: Templates & Settings */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveConfig} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Channel Gateway Enabling */}
          <Card style={{ padding: '1.75rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)', marginBottom: '0.5rem' }}>Outreach Gateways</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginBottom: '1.5rem' }}>Select active communications channels for automatic billing triggers.</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
              
              {/* WhatsApp Option */}
              <div style={{ padding: '1rem', borderRadius: '0.75rem', border: '1px solid var(--outline-variant)', background: 'var(--surface-low)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#166534' }}>
                    <MessageCircle size={20} />
                  </div>
                  <div>
                    <h4 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'white' }}>WhatsApp Automation</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Deliver invoices via WhatsApp API</p>
                  </div>
                </div>
                <input 
                  type="checkbox" 
                  checked={whatsappEnabled} 
                  onChange={(e) => setWhatsappEnabled(e.target.checked)} 
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
              </div>

              {/* Email Option */}
              <div style={{ padding: '1rem', borderRadius: '0.75rem', border: '1px solid var(--outline-variant)', background: 'var(--surface-low)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1e40af' }}>
                    <Mail size={20} />
                  </div>
                  <div>
                    <h4 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'white' }}>Email Dispatcher</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Send SMTP HTML invoices</p>
                  </div>
                </div>
                <input 
                  type="checkbox" 
                  checked={emailEnabled} 
                  onChange={(e) => setEmailEnabled(e.target.checked)} 
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
              </div>

              {/* SMS Option */}
              <div style={{ padding: '1rem', borderRadius: '0.75rem', border: '1px solid var(--outline-variant)', background: 'var(--surface-low)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#92400e' }}>
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h4 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'white' }}>SMS Alert Gateway</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Send DLT-compliant text SMS</p>
                  </div>
                </div>
                <input 
                  type="checkbox" 
                  checked={smsEnabled} 
                  onChange={(e) => setSmsEnabled(e.target.checked)} 
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
              </div>

            </div>
          </Card>

          {/* Template Editors */}
          <Card style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)' }}>Outreach Templates</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem' }}>
                Define template contents. You can use dynamic variables: <code>{`{student_name}`}</code>, <code>{`{due_amount}`}</code>, <code>{`{due_date}`}</code>, <code>{`{month}`}</code>, and <code>{`{payment_link}`}</code>.
              </p>
            </div>

            {/* WhatsApp Template */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 700, color: '#2ecc71' }}>
                <MessageCircle size={16} /> WhatsApp Message Template
              </label>
              <textarea
                value={whatsappTemplate}
                onChange={(e) => setWhatsappTemplate(e.target.value)}
                className="form-input"
                style={{ minHeight: '90px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem' }}
                required
              />
            </div>

            {/* Email Template */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 700, color: '#3b82f6' }}>
                <Mail size={16} /> Email Body Content
              </label>
              <textarea
                value={emailTemplate}
                onChange={(e) => setEmailTemplate(e.target.value)}
                className="form-input"
                style={{ minHeight: '120px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem' }}
                required
              />
            </div>

            {/* SMS Template */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 700, color: '#f59e0b' }}>
                <MessageSquare size={16} /> SMS Text Template
              </label>
              <textarea
                value={smsTemplate}
                onChange={(e) => setSmsTemplate(e.target.value)}
                className="form-input"
                style={{ minHeight: '70px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem' }}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1.25rem' }}>
              <Button
                type="submit"
                disabled={isSaving}
                style={{
                  background: 'linear-gradient(135deg, #1a7f4e, #2ecc71)',
                  color: 'white',
                  fontWeight: 700,
                  padding: '0.625rem 1.5rem',
                  borderRadius: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <Save size={16} />
                {isSaving ? 'Saving parameters...' : 'Save Settings'}
              </Button>
            </div>

          </Card>
        </form>
      )}

      {/* Tab: Dispatch Logs History */}
      {activeTab === 'history' && (
        <Card style={{ padding: '1.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)' }}>Outreach logs history</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem', marginBottom: '1.5rem' }}>Record of sent payment reminders and invoice alerts.</p>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Resident</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Notification Type</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Message Snippet</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Sent Date</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Delivery Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((log, idx) => (
                  <tr key={log.id} style={{ borderBottom: idx < history.length - 1 ? '1px solid rgba(255,255,255,0.04)' : undefined, fontSize: '0.875rem' }}>
                    <td style={{ padding: '1rem', fontWeight: 700, color: 'white' }}>{log.studentName}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: log.type.includes('whatsapp') ? '#2ecc71' : log.type.includes('email') ? '#3b82f6' : '#f59e0b',
                        background: log.type.includes('whatsapp') ? 'rgba(46, 204, 113, 0.1)' : log.type.includes('email') ? 'rgba(59, 130, 246, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                        border: log.type.includes('whatsapp') ? '1px solid rgba(46, 204, 113, 0.2)' : log.type.includes('email') ? '1px solid rgba(59, 130, 246, 0.2)' : '1px solid rgba(245, 158, 11, 0.2)',
                      }}>
                        {log.type.replace('reminder_', '').replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', color: 'rgba(255,255,255,0.65)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.message}>
                      {log.message}
                    </td>
                    <td style={{ padding: '1rem', color: 'rgba(255,255,255,0.5)' }}>{formatDate(log.createdAt)}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        ● Delivered
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Manual Dispatch Modal */}
      {selectedStudent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'rgba(0,0,0,0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999,
          padding: '1.5rem',
        }}>
          <div style={{
            background: 'white',
            borderRadius: '1.5rem',
            width: '100%',
            maxWidth: '600px',
            boxShadow: '0 20px 50px rgba(0,0,0,0.15)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            border: '1px solid var(--surface-container)'
          }}>
            {/* Modal Header */}
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--surface-low)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 850, color: 'var(--on-surface)' }}>
                  Compose Outreach Message
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>
                  Targeting: {selectedStudent.studentName} (Room {selectedStudent.roomNumber})
                </p>
              </div>
              <button 
                onClick={() => setSelectedStudent(null)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.5rem', color: 'var(--outline)' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Channel Selector */}
              <div>
                <label className="form-label">Outreach Channel</label>
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.25rem' }}>
                  {[
                    { id: 'whatsapp', label: 'WhatsApp API', icon: <MessageCircle size={16} />, activeColor: '#2ecc71' },
                    { id: 'email', label: 'Email SMTP', icon: <Mail size={16} />, activeColor: '#3b82f6' },
                    { id: 'sms', label: 'SMS Gateway', icon: <MessageSquare size={16} />, activeColor: '#f59e0b' },
                  ].map((chan) => (
                    <button
                      key={chan.id}
                      type="button"
                      onClick={() => setSelectedChannel(chan.id as any)}
                      style={{
                        flex: 1,
                        padding: '0.625rem',
                        borderRadius: '0.5rem',
                        border: selectedChannel === chan.id ? `2px solid ${chan.activeColor}` : '1px solid var(--outline-variant)',
                        background: selectedChannel === chan.id ? 'var(--surface-low)' : 'transparent',
                        color: selectedChannel === chan.id ? 'var(--on-surface)' : 'var(--on-surface-variant)',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.4rem',
                        transition: 'all 150ms'
                      }}
                    >
                      {chan.icon}
                      {chan.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Composer */}
              <div>
                <label className="form-label">Message Preview & Edit</label>
                <textarea
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                  className="form-input"
                  style={{ minHeight: '120px', resize: 'vertical', fontSize: '0.85rem' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                <Info size={18} style={{ color: '#0060ad', flexShrink: 0, marginTop: '0.1rem' }} />
                <p style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.4 }}>
                  All custom compositions will automatically append the secure payment token endpoint generated by PGable billing engine.
                </p>
              </div>

            </div>

            {/* Modal Footer */}
            <div style={{ 
              padding: '1.25rem 1.5rem', 
              borderTop: '1px solid var(--surface-low)', 
              display: 'flex', 
              justifyContent: 'flex-end', 
              gap: '0.75rem',
              background: 'var(--surface-low)'
            }}>
              <button
                onClick={() => setSelectedStudent(null)}
                className="btn btn-secondary"
                disabled={isSending}
                style={{ padding: '0.625rem 1.25rem' }}
              >
                Cancel
              </button>
              
              <button
                onClick={handleSendReminder}
                disabled={isSending}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: 'linear-gradient(135deg, #0060ad, #007dd1)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 4px 12px rgba(0,96,173,0.2)',
                  transition: 'all 200ms',
                }}
              >
                <SendHorizontal size={16} /> 
                {isSending ? 'Dispatching...' : 'Dispatch Alert Now'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
