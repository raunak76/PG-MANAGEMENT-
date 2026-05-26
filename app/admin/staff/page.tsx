'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  Users, Sparkles, ShieldCheck, Mail, UserCheck, 
  Trash2, Plus, Info, Loader2, KeyRound, AlertTriangle
} from 'lucide-react';
import { SubscriptionLock } from '@/components/admin/SubscriptionLock';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
}

export default function AdminStaffPage() {
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  // Invite modal controls
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('warden');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Revoke state
  const [revokingId, setRevokingId] = useState<string | null>(null);

  useEffect(() => {
    fetchStaff();
  }, []);

  async function fetchStaff() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/staff');
      if (res.status === 403) {
        setIsLocked(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setStaffList(data);
        setError(null);
      } else {
        setError('Failed to fetch staff members list.');
      }
    } catch (err) {
      setError('Connection failed. Please check network and try again.');
    } finally {
      setLoading(false);
    }
  }

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName || !inviteEmail || !inviteRole) return;
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: inviteName,
          email: inviteEmail,
          role: inviteRole
        })
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(data.message || 'Staff invitation sent successfully!');
        if (data.staff) {
          setStaffList(prev => [data.staff, ...prev]);
        }
        setShowInviteModal(false);
        setInviteName('');
        setInviteEmail('');
        setInviteRole('warden');
      } else {
        const errData = await res.json();
        toast.error(errData.error || 'Failed to dispatch staff invitation.');
      }
    } catch (err) {
      toast.error('Network error during invitation dispatch.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeStaff = async (id: string) => {
    setRevokingId(id);
    try {
      const res = await fetch(`/api/admin/staff/${id}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        toast.success('Staff credentials successfully revoked.');
        setStaffList(prev => prev.filter(s => s.id !== id));
      } else {
        toast.error('Failed to revoke staff credentials.');
      }
    } catch (err) {
      toast.error('Network error revoking credentials.');
    } finally {
      setRevokingId(null);
    }
  };

  if (isLocked) {
    return (
      <SubscriptionLock
        featureName="Multi-Staff & Sub-Accounts"
        requiredPlan="Premium Plan"
        description="Invite wardens, managers, and accountants with secure role-based gating controls to delegate day-to-day PG tasks."
      />
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: '#0060ad' }} />
        <p style={{ color: 'var(--on-surface-variant)', fontWeight: 500 }}>Retrieving staff roster...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
          <AlertTriangle size={32} color="#dc2626" />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'var(--on-surface)' }}>Failed to Load Staff Directory</h2>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.95rem', marginBottom: '1.5rem' }}>{error}</p>
        <Button onClick={fetchStaff} style={{ background: '#0060ad', color: '#fff', fontWeight: 600 }}>Retry connection</Button>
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
              <Sparkles size={10} /> Premium Feature
            </span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Users size={32} style={{ color: '#0060ad' }} />
            Staff & Sub-Accounts
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Manage role-based system accounts for Warden, Manager, and Accountant sub-users.
          </p>
        </div>

        <Button
          onClick={() => setShowInviteModal(true)}
          style={{
            background: 'linear-gradient(135deg, #0060ad, #007dd1)',
            color: 'white',
            fontWeight: 700,
            padding: '0.625rem 1.25rem',
            borderRadius: '0.75rem',
            boxShadow: '0 4px 12px rgba(0, 96, 173, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            cursor: 'pointer'
          }}
        >
          <Plus size={18} />
          Invite Staff Member
        </Button>
      </div>

      {/* Staff Roster Grid */}
      <Card style={{ padding: '1.75rem' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)', marginBottom: '1.25rem' }}>Authorized Team Members</h3>
        
        {staffList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--on-surface-variant)' }}>
            <Users size={48} style={{ color: 'var(--outline-variant)', marginBottom: '1rem' }} />
            <p style={{ fontWeight: 800, color: 'var(--on-surface)' }}>No Staff Accounts Found</p>
            <p style={{ fontSize: '0.85rem' }}>You have not invited any warden or sub-account managers yet.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Name</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Email Address</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Role Level</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Added Date</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((member, idx) => (
                  <tr key={member.id} style={{ borderBottom: idx < staffList.length - 1 ? '1px solid rgba(255,255,255,0.04)' : undefined, fontSize: '0.875rem' }}>
                    <td style={{ padding: '1rem', fontWeight: 700, color: 'white' }}>{member.name}</td>
                    <td style={{ padding: '1rem', color: 'rgba(255,255,255,0.7)' }}>{member.email}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: member.role === 'manager' ? '#3b82f6' : member.role === 'warden' ? '#8b5cf6' : '#10b981',
                        background: member.role === 'manager' ? 'rgba(59, 130, 246, 0.1)' : member.role === 'warden' ? 'rgba(139, 92, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                        border: member.role === 'manager' ? '1px solid rgba(59, 130, 246, 0.2)' : member.role === 'warden' ? '1px solid rgba(139, 92, 246, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)',
                      }}>
                        {member.role}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: member.status === 'active' ? '#10b981' : '#f59e0b',
                        background: member.status === 'active' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(245, 158, 11, 0.05)',
                      }}>
                        ● {member.status === 'active' ? 'Active' : 'Invited'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', color: 'rgba(255,255,255,0.5)' }}>{formatDate(member.createdAt)}</td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <Button
                        onClick={() => handleRevokeStaff(member.id)}
                        disabled={revokingId === member.id}
                        style={{
                          background: 'transparent',
                          border: '1px solid rgba(239, 68, 68, 0.2)',
                          color: '#ef4444',
                          fontSize: '0.75rem',
                          padding: '0.35rem 0.75rem',
                          borderRadius: '0.5rem',
                          cursor: 'pointer',
                          fontWeight: 600,
                          transition: 'all 200ms'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Trash2 size={12} style={{ marginRight: '0.25rem', display: 'inline-block', verticalAlign: 'middle' }} />
                        Revoke
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Invite Staff Dialog Modal */}
      {showInviteModal && (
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
            maxWidth: '500px',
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
                  Invite Staff Member
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>
                  Create sub-accounts to delegate PG admin tasks.
                </p>
              </div>
              <button 
                onClick={() => setShowInviteModal(false)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.5rem', color: 'var(--outline)' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleInviteStaff}>
              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                
                {/* Name */}
                <div>
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Chandra"
                    className="form-input"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    required
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    placeholder="e.g. ramesh@gmail.com"
                    className="form-input"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                </div>

                {/* Role select */}
                <div>
                  <label className="form-label">Sub-Account Role Level</label>
                  <select
                    className="form-input"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    style={{ cursor: 'pointer' }}
                  >
                    <option value="warden">Warden (Manage Gate Passes & Room Details)</option>
                    <option value="manager">Manager (Manage Students & Complaints)</option>
                    <option value="accountant">Accountant (Manage Payments & Expenses)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                  <Info size={18} style={{ color: '#0060ad', flexShrink: 0, marginTop: '0.1rem' }} />
                  <p style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.4 }}>
                    An invitation link with setup credentials will be dispatched to the email.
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
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="btn btn-secondary"
                  disabled={isSubmitting}
                  style={{ padding: '0.625rem 1.25rem' }}
                >
                  Cancel
                </button>
                
                <button
                  type="submit"
                  disabled={isSubmitting}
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
                  <KeyRound size={16} /> 
                  {isSubmitting ? 'Inviting...' : 'Send Invitation'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
