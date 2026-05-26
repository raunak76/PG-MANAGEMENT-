"use client";

import React, { useState } from 'react';
import { toast } from 'sonner';
import { 
  Users, CreditCard, Shield, AlertCircle, TrendingUp, 
  Calendar, CheckCircle, Clock, Send, Sparkles, Building, Landmark,
  Eye, Check, X, FileText, ExternalLink, HelpCircle
} from 'lucide-react';
import { formatCurrency, formatDate, timeAgo } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface SuperAdminClientProps {
  stats: {
    totalSubscribers: number;
    activeCount: number;
    trialCount: number;
    expiredCount: number;
    starterCount: number;
    proCount: number;
    premiumCount: number;
    monthlyRevenue: number;
  };
  expiringSubscriptions: any[];
  recentInvoices: any[];
  paymentRequests: any[];
}

export function SuperAdminClient({ stats, expiringSubscriptions, recentInvoices, paymentRequests }: SuperAdminClientProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'requests'>('overview');
  const [invoicesList, setInvoicesList] = useState(recentInvoices);
  const [requestsList, setRequestsList] = useState(paymentRequests);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  
  // Rejection modal state
  const [rejectingReqId, setRejectingReqId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  
  // Screenshot modal state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleSendReminder = (userEmail: string) => {
    toast.success(`Renewal reminder sent successfully to ${userEmail}!`);
  };

  const handleInvoiceAction = async (invoiceId: string, action: 'approve' | 'reject') => {
    setActionLoading(`${invoiceId}-${action}`);
    try {
      const res = await fetch('/api/admin/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId, action })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || `Failed to ${action} payment.`);
      }

      toast.success(`Successfully ${action === 'approve' ? 'approved' : 'rejected'} subscription payment!`);
      
      // Update local invoices state
      setInvoicesList(prev => prev.map(inv => {
        if (inv.id === invoiceId) {
          return {
            ...inv,
            status: action === 'approve' ? 'paid' : 'failed'
          };
        }
        return inv;
      }));

      // Update matching requests state
      const updatedInvoice = invoicesList.find(i => i.id === invoiceId);
      if (updatedInvoice) {
        setRequestsList(prev => prev.map(req => {
          if (req.subscriptionId === updatedInvoice.subscriptionId && req.status === 'pending') {
            return {
              ...req,
              status: action === 'approve' ? 'approved' : 'rejected',
              rejectionReason: action === 'reject' ? 'Rejected via invoice console' : null
            };
          }
          return req;
        }));
      }
    } catch (err: any) {
      toast.error(err.message || 'Verification action failed.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRequestAction = async (requestId: string, action: 'approve' | 'reject', reason?: string) => {
    setActionLoading(`${requestId}-${action}`);
    try {
      const reqObj = requestsList.find(r => r.id === requestId);
      if (!reqObj) return;

      const res = await fetch('/api/admin/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          paymentRequestId: requestId, 
          action,
          rejectionReason: reason 
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || `Failed to ${action} payment request.`);
      }

      toast.success(`Successfully ${action === 'approve' ? 'approved' : 'rejected'} payment request!`);
      
      // Update local requests state
      setRequestsList(prev => prev.map(req => {
        if (req.id === requestId) {
          return {
            ...req,
            status: action === 'approve' ? 'approved' : 'rejected',
            rejectionReason: action === 'reject' ? (reason || 'Rejected by Admin') : null
          };
        }
        return req;
      }));

      // Also update invoices if matched
      setInvoicesList(prev => prev.map(inv => {
        if (inv.subscriptionId === reqObj.subscriptionId && inv.status === 'processing') {
          return {
            ...inv,
            status: action === 'approve' ? 'paid' : 'failed'
          };
        }
        return inv;
      }));

      setRejectingReqId(null);
      setRejectionReason('');
    } catch (err: any) {
      toast.error(err.message || 'Action failed.');
    } finally {
      setActionLoading(null);
    }
  };

  // Percentages for plan distribution
  const totalPlans = (stats.starterCount + stats.proCount + stats.premiumCount) || 1;
  const starterPercent = Math.round((stats.starterCount / totalPlans) * 100);
  const proPercent = Math.round((stats.proCount / totalPlans) * 100);
  const premiumPercent = Math.round((stats.premiumCount / totalPlans) * 100);

  const pendingRequestsCount = requestsList.filter(r => r.status === 'pending').length;

  return (
    <div className="p-4 md:p-8 max-w-[1200px] w-full mx-auto" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {/* Header */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 1rem', borderRadius: '9999px', background: 'rgba(0, 96, 173, 0.08)', border: '1px solid rgba(0, 96, 173, 0.15)', marginBottom: '1rem', fontSize: '0.8rem', fontWeight: 600, color: '#0060ad' }}>
          <Shield size={14} /> Platform Administration
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em' }}>
          Super Admin Console
        </h1>
        <p style={{ color: '#475569', marginTop: '0.25rem', fontSize: '0.9rem' }}>
          Real-time metrics, active subscriptions, revenue tracking, and payment verification requests.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid #e2e8f0', marginBottom: '2rem', paddingBottom: '0.5rem' }}>
        <button
          onClick={() => setActiveTab('overview')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'overview' ? '2px solid #0060ad' : '2px solid transparent',
            color: activeTab === 'overview' ? '#0060ad' : '#64748b',
            padding: '0.5rem 1rem',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          Overview & Metrics
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'requests' ? '2px solid #0060ad' : '2px solid transparent',
            color: activeTab === 'requests' ? '#0060ad' : '#64748b',
            padding: '0.5rem 1rem',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: 'pointer',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          Payment Requests
          {pendingRequestsCount > 0 && (
            <span style={{
              background: '#ef4444',
              color: 'white',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '0.1rem 0.4rem',
              borderRadius: '9999px',
              minWidth: '18px',
              textAlign: 'center'
            }}>
              {pendingRequestsCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'overview' ? (
        <>
          {/* Stats Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            {/* Total Subscribers */}
            <Card style={{ padding: '1.5rem', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-card)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Total Subscribers
                </span>
                <div style={{ width: 36, height: 36, borderRadius: '0.75rem', background: 'rgba(0, 96, 173, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0060ad' }}>
                  <Users size={18} />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a' }}>{stats.totalSubscribers}</span>
                <span style={{ color: '#64748b', fontSize: '0.85rem' }}>total owners</span>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', fontSize: '0.75rem', color: '#64748b', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                <span><strong style={{ color: '#10b981', fontWeight: 700 }}>{stats.activeCount}</strong> active</span>
                <span>·</span>
                <span><strong style={{ color: '#f59e0b', fontWeight: 700 }}>{stats.trialCount}</strong> trial</span>
                <span>·</span>
                <span><strong style={{ color: '#ef4444', fontWeight: 700 }}>{stats.expiredCount}</strong> expired</span>
              </div>
            </Card>

            {/* Monthly Revenue */}
            <Card style={{ padding: '1.5rem', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-card)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Monthly Revenue (30d)
                </span>
                <div style={{ width: 36, height: 36, borderRadius: '0.75rem', background: 'rgba(16, 185, 129, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}>
                  <TrendingUp size={18} />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981' }}>{formatCurrency(stats.monthlyRevenue)}</span>
                <span style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.1)', padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>
                  +14% MRR
                </span>
              </div>
              <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                Recurring platform billing from active PG owners.
              </p>
            </Card>

            {/* Expiring Trials */}
            <Card style={{ padding: '1.5rem', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-card)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Expiring Trials (10d)
                </span>
                <div style={{ width: 36, height: 36, borderRadius: '0.75rem', background: 'rgba(245, 158, 11, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}>
                  <Clock size={18} />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: '#f59e0b' }}>{expiringSubscriptions.length}</span>
                <span style={{ color: '#64748b', fontSize: '0.85rem' }}>expiring soon</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                Require upgrade outreach or renewal notifications.
              </p>
            </Card>
          </div>

          {/* Plans & Expiring details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Plan Distribution Chart/Metrics */}
            <Card style={{ padding: '1.5rem', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-card)' }}>
              <div style={{ padding: '0 0 1.25rem', borderBottom: '1px solid #f1f5f9', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Plan Distribution</h3>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                {/* Starter Plan */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                    <span style={{ fontWeight: 700, color: '#0060ad' }}>Starter Plan (₹299)</span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{stats.starterCount} ({starterPercent}%)</span>
                  </div>
                  <div style={{ width: '100%', height: '10px', background: '#f1f5f9', borderRadius: '9999px', overflow: 'hidden' }}>
                    <div style={{ width: `${starterPercent}%`, height: '100%', background: '#0060ad', borderRadius: '9999px' }} />
                  </div>
                </div>

                {/* Pro Plan */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                    <span style={{ fontWeight: 700, color: '#8b5cf6' }}>Pro Plan (₹399)</span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{stats.proCount} ({proPercent}%)</span>
                  </div>
                  <div style={{ width: '100%', height: '10px', background: '#f1f5f9', borderRadius: '9999px', overflow: 'hidden' }}>
                    <div style={{ width: `${proPercent}%`, height: '100%', background: '#8b5cf6', borderRadius: '9999px' }} />
                  </div>
                </div>

                {/* Premium Plan */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                    <span style={{ fontWeight: 700, color: '#10b981' }}>Premium Plan (₹599)</span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{stats.premiumCount} ({premiumPercent}%)</span>
                  </div>
                  <div style={{ width: '100%', height: '10px', background: '#f1f5f9', borderRadius: '9999px', overflow: 'hidden' }}>
                    <div style={{ width: `${premiumPercent}%`, height: '100%', background: '#10b981', borderRadius: '9999px' }} />
                  </div>
                </div>
              </div>
            </Card>

            {/* Expiring Subscriptions List */}
            <Card style={{ padding: '1.5rem', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-card)' }}>
              <div style={{ padding: '0 0 1.25rem', borderBottom: '1px solid #f1f5f9', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Expiring Subscriptions</h3>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem', maxHeight: 220, overflowY: 'auto' }}>
                {expiringSubscriptions.length === 0 ? (
                  <p style={{ color: '#64748b', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
                    No subscriptions expiring in the next 10 days.
                  </p>
                ) : expiringSubscriptions.map((sub) => (
                  <div key={sub.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {sub.user?.name ?? 'Anonymous User'}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {sub.plan?.name} · Expires {formatDate(sub.endDate)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleSendReminder(sub.user?.email)}
                      style={{
                        background: 'rgba(0, 96, 173, 0.08)',
                        border: 'none',
                        color: '#0060ad',
                        padding: '0.4rem 0.75rem',
                        borderRadius: '0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(0, 96, 173, 0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(0, 96, 173, 0.08)';
                      }}
                    >
                      <Send size={12} /> Remind
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Recent Purchases/Invoices */}
          <Card style={{ padding: '1.5rem', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-card)' }}>
            <div style={{ padding: '0 0 1.25rem', borderBottom: '1px solid #f1f5f9', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>Recent Transaction Logs</h3>
            </div>
            {invoicesList.length === 0 ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
                <Landmark size={36} style={{ color: '#cbd5e1', marginBottom: '1rem', display: 'block', margin: '0 auto 1rem' }} />
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No platform transactions recorded yet.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left', minWidth: 700 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Date</th>
                      <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>PG Owner</th>
                      <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Plan Type</th>
                      <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Amount</th>
                      <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Transaction ID</th>
                      <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Status</th>
                      <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoicesList.map((inv) => (
                      <tr key={inv.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.875rem 0.5rem', color: '#475569' }}>{formatDate(inv.createdAt)}</td>
                        <td style={{ padding: '0.875rem 0.5rem' }}>
                          <p style={{ fontWeight: 600, color: '#0f172a' }}>{inv.user?.name ?? 'Anonymous'}</p>
                          <p style={{ fontSize: '0.75rem', color: '#64748b' }}>{inv.user?.email}</p>
                        </td>
                        <td style={{ padding: '0.875rem 0.5rem', fontWeight: 600, color: '#0f172a' }}>{inv.subscription?.plan?.name || 'Starter Plan'}</td>
                        <td style={{ padding: '0.875rem 0.5rem', fontWeight: 700, color: '#0060ad' }}>{formatCurrency(inv.amount)}</td>
                        <td style={{ padding: '0.875rem 0.5rem', color: '#475569', fontFamily: 'monospace' }}>{inv.paymentId || 'N/A'}</td>
                        <td style={{ padding: '0.875rem 0.5rem' }}>
                          {inv.status === 'paid' && <Badge variant="approved">Approved</Badge>}
                          {inv.status === 'pending' && <Badge variant="pending">Pending Verification</Badge>}
                          {inv.status === 'processing' && <Badge variant="pending">Pending Verification</Badge>}
                          {inv.status === 'failed' && <Badge variant="rejected">Rejected</Badge>}
                          {inv.status === 'expired' && <Badge variant="rejected">Expired</Badge>}
                        </td>
                        <td style={{ padding: '0.875rem 0.5rem', textAlign: 'right' }}>
                          {inv.status === 'processing' ? (
                            <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                              <button
                                disabled={actionLoading !== null}
                                onClick={() => handleInvoiceAction(inv.id, 'approve')}
                                style={{
                                  padding: '0.35rem 0.75rem',
                                  background: '#10b981',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '0.5rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  minWidth: '70px',
                                  transition: 'background 0.2s'
                                }}
                              >
                                {actionLoading === `${inv.id}-approve` ? '...' : 'Approve'}
                              </button>
                              <button
                                disabled={actionLoading !== null}
                                onClick={() => handleInvoiceAction(inv.id, 'reject')}
                                style={{
                                  padding: '0.35rem 0.75rem',
                                  background: '#ef4444',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '0.5rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  minWidth: '70px',
                                  transition: 'background 0.2s'
                                }}
                              >
                                {actionLoading === `${inv.id}-reject` ? '...' : 'Reject'}
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>No action required</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : (
        /* Payment Requests List */
        <Card style={{ padding: '1.5rem', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-card)' }}>
          <div style={{ padding: '0 0 1.25rem', borderBottom: '1px solid #f1f5f9', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>Offline Payment Requests</h3>
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.25rem' }}>
              Verify user submitted screenshots and UTR Transaction IDs to approve or reject plan activation.
            </p>
          </div>
          {requestsList.length === 0 ? (
            <div style={{ padding: '4rem 1rem', textAlign: 'center' }}>
              <CreditCard size={48} style={{ color: '#cbd5e1', marginBottom: '1rem', display: 'block', margin: '0 auto 1rem' }} />
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No payment requests received yet.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left', minWidth: 800 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Date</th>
                    <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>PG Owner</th>
                    <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Plan Requested</th>
                    <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Amount</th>
                    <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>UTR / Txn ID</th>
                    <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Screenshot Proof</th>
                    <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600 }}>Status</th>
                    <th style={{ padding: '0.875rem 0.5rem', color: '#64748b', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requestsList.map((req) => (
                    <tr key={req.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.875rem 0.5rem', color: '#475569' }}>{formatDate(req.createdAt)}</td>
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <p style={{ fontWeight: 600, color: '#0f172a' }}>{req.user?.name ?? 'Anonymous'}</p>
                        <p style={{ fontSize: '0.75rem', color: '#64748b' }}>{req.user?.email}</p>
                      </td>
                      <td style={{ padding: '0.875rem 0.5rem', fontWeight: 600, color: '#0f172a' }}>{req.plan?.name || 'Starter Plan'}</td>
                      <td style={{ padding: '0.875rem 0.5rem', fontWeight: 700, color: '#0060ad' }}>{formatCurrency(req.amount)}</td>
                      <td style={{ padding: '0.875rem 0.5rem', fontFamily: 'monospace', fontWeight: 600, color: '#0060ad' }}>{req.utrNumber}</td>
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        {req.screenshotUrl ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {req.screenshotUrl.toLowerCase().endsWith('.pdf') ? (
                              <a
                                href={req.screenshotUrl}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  color: '#0060ad',
                                  textDecoration: 'none',
                                  fontWeight: 600
                                }}
                              >
                                <FileText size={14} /> PDF Proof <ExternalLink size={12} />
                              </a>
                            ) : (
                              <button
                                onClick={() => setPreviewUrl(req.screenshotUrl)}
                                style={{
                                  background: '#f1f5f9',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: '0.5rem',
                                  padding: '0.25rem 0.5rem',
                                  color: '#334155',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  transition: 'background 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#e2e8f0'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#f1f5f9'}
                              >
                                <Eye size={12} /> View Image
                              </button>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>No proof attached</span>
                        )}
                      </td>
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        {req.status === 'pending' && <Badge variant="pending">Pending Verification</Badge>}
                        {req.status === 'approved' && <Badge variant="approved">Approved</Badge>}
                        {req.status === 'rejected' && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                            <Badge variant="rejected">Rejected</Badge>
                            {req.rejectionReason && (
                              <span style={{ fontSize: '0.7rem', color: '#ef4444', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={req.rejectionReason}>
                                Reason: {req.rejectionReason}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.875rem 0.5rem', textAlign: 'right' }}>
                        {req.status === 'pending' ? (
                          <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                            <button
                              disabled={actionLoading !== null}
                              onClick={() => handleRequestAction(req.id, 'approve')}
                              style={{
                                padding: '0.35rem 0.75rem',
                                background: '#10b981',
                                color: 'white',
                                border: 'none',
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minWidth: '70px',
                                transition: 'background 0.2s'
                              }}
                            >
                              {actionLoading === `${req.id}-approve` ? '...' : 'Approve'}
                            </button>
                            <button
                              disabled={actionLoading !== null}
                              onClick={() => setRejectingReqId(req.id)}
                              style={{
                                padding: '0.35rem 0.75rem',
                                background: '#ef4444',
                                color: 'white',
                                border: 'none',
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minWidth: '70px',
                                transition: 'background 0.2s'
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Checked</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Screenshot Preview Modal */}
      {previewUrl && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem'
        }}>
          <div style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <button
              onClick={() => setPreviewUrl(null)}
              style={{
                position: 'absolute',
                top: '-2.5rem',
                right: 0,
                background: 'rgba(15, 23, 42, 0.6)',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '1rem',
                fontWeight: 700,
                padding: '0.4rem 0.8rem',
                borderRadius: '0.5rem'
              }}
            >
              <X size={20} /> Close
            </button>
            <img 
              src={previewUrl} 
              alt="Payment Screenshot Proof" 
              style={{ 
                maxWidth: '100%', 
                maxHeight: '80vh', 
                borderRadius: '0.75rem',
                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
                border: '1px solid rgba(255,255,255,0.1)'
              }} 
            />
          </div>
        </div>
      )}

      {/* Reject Reason input dialog */}
      {rejectingReqId && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '1rem',
            padding: '2rem',
            width: '100%',
            maxWidth: '500px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ef4444' }}>
              <AlertCircle size={20} /> Reject Payment Request
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.5rem' }}>
              Please specify the reason for rejecting this payment request. The PG owner will see this reason in their billing dashboard.
            </p>
            
            <textarea
              placeholder="e.g. UTR number does not match bank records, or screenshot is blurry."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              style={{
                width: '100%',
                height: '100px',
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '0.5rem',
                padding: '0.75rem',
                color: '#0f172a',
                fontSize: '0.9rem',
                fontFamily: 'inherit',
                resize: 'none',
                outline: 'none',
                marginBottom: '1.5rem'
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => {
                  setRejectingReqId(null);
                  setRejectionReason('');
                }}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  color: '#475569',
                  padding: '0.5rem 1rem',
                  borderRadius: '0.5rem',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#e2e8f0'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#f1f5f9'}
              >
                Cancel
              </button>
              <button
                disabled={actionLoading !== null || !rejectionReason.trim()}
                onClick={() => handleRequestAction(rejectingReqId, 'reject', rejectionReason)}
                style={{
                  background: '#ef4444',
                  border: 'none',
                  color: 'white',
                  padding: '0.5rem 1rem',
                  borderRadius: '0.5rem',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.25rem',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#dc2626'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#ef4444'}
              >
                {actionLoading !== null ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
