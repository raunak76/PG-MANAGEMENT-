'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { 
  User, Phone, CreditCard, ShieldCheck, Check, X, 
  Trash2, ShieldAlert, ChevronRight, Calendar, Info 
} from 'lucide-react';

interface Visitor {
  id: string;
  visitorName: string;
  phone: string;
  relation: string;
  entryTime: string;
  exitTime: string;
  status: string;
  createdAt: string;
}

interface RoomTransfer {
  id: string;
  fromRoom: { roomNumber: string } | null;
  fromBed: string | null;
  toRoom: { roomNumber: string } | null;
  toBed: string | null;
  transferDate: string;
  reason: string | null;
}

interface Student {
  id: string;
  status: string;
  parentName: string | null;
  parentPhone: string | null;
  securityDepositAmount: number;
  refundableAmount: number;
  depositDeductions: number;
  depositStatus: string;
  refundStatus: string;
  visitors?: Visitor[];
  roomTransfers?: RoomTransfer[];
}

interface StudentOperationalManagerProps {
  student: Student;
}

export default function StudentOperationalManager({ student }: StudentOperationalManagerProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Form State: Emergency & Deposit
  const [parentName, setParentName] = useState(student.parentName || '');
  const [parentPhone, setParentPhone] = useState(student.parentPhone || '');
  const [depositAmount, setDepositAmount] = useState(String(student.securityDepositAmount));
  const [refundableAmount, setRefundableAmount] = useState(String(student.refundableAmount));
  const [deductions, setDeductions] = useState(String(student.depositDeductions));
  const [depositStatus, setDepositStatus] = useState(student.depositStatus);
  const [refundStatus, setRefundStatus] = useState(student.refundStatus);

  // Form State: Account Actions
  const [actionReason, setActionReason] = useState('');

  // Local state for Visitor requests list
  const [visitorsList, setVisitorsList] = useState<Visitor[]>(student.visitors || []);

  const triggerToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleUpdateDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/students/${student.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_details',
          parentName,
          parentPhone,
          securityDepositAmount: Number(depositAmount),
          refundableAmount: Number(refundableAmount),
          depositDeductions: Number(deductions),
          depositStatus,
          refundStatus
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update details');

      triggerToast('Operational details updated successfully!');
      router.refresh();
    } catch (err: any) {
      triggerToast(err.message || 'Error updating details', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountAction = async (action: 'deactivate' | 'remove' | 'activate') => {
    if (action !== 'activate' && !actionReason.trim()) {
      triggerToast('Please provide a reason for deactivation/removal', 'error');
      return;
    }

    if (!confirm(`Are you sure you want to ${action} this student account?`)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/students/${student.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          reason: actionReason
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to execute account action');

      triggerToast(`Student successfully ${action === 'activate' ? 'activated' : action === 'deactivate' ? 'deactivated' : 'removed'}!`);
      setActionReason('');
      router.refresh();
    } catch (err: any) {
      triggerToast(err.message || 'Error executing action', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVisitorStatus = async (visitorId: string, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/admin/visitors/${visitorId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update request');

      triggerToast(`Visitor request ${status}!`);
      setVisitorsList(prev => prev.map(v => v.id === visitorId ? { ...v, status } : v));
      router.refresh();
    } catch (err: any) {
      triggerToast(err.message || 'Error updating request', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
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
          animation: 'slideIn 300ms ease-out'
        }}>
          {toast.text}
        </div>
      )}

      {/* Grid for forms */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1.5rem' }}>
        
        {/* Deposit & Emergency Form */}
        <Card>
          <CardHeader>
            <CardTitle>Deposit & Emergency Contact Settings</CardTitle>
          </CardHeader>
          <form onSubmit={handleUpdateDetails} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>Guardian Name</label>
                <input
                  className="form-input"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="e.g. John Doe Sr."
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>Guardian Phone</label>
                <input
                  className="form-input"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', borderTop: '1px solid var(--surface-low)', paddingTop: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>Deposit Paid (₹)</label>
                <input
                  type="number"
                  className="form-input"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>Refundable (₹)</label>
                <input
                  type="number"
                  className="form-input"
                  value={refundableAmount}
                  onChange={(e) => setRefundableAmount(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>Deductions (₹)</label>
                <input
                  type="number"
                  className="form-input"
                  value={deductions}
                  onChange={(e) => setDeductions(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>Deposit Status</label>
                <select
                  className="form-input"
                  value={depositStatus}
                  onChange={(e) => setDepositStatus(e.target.value)}
                  style={{ background: 'white' }}
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>Refund Status</label>
                <select
                  className="form-input"
                  value={refundStatus}
                  onChange={(e) => setRefundStatus(e.target.value)}
                  style={{ background: 'white' }}
                >
                  <option value="none">None</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                background: 'var(--primary)',
                color: 'white',
                border: 'none',
                padding: '0.6rem',
                borderRadius: '0.5rem',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                marginTop: '0.5rem'
              }}
            >
              {loading ? 'Saving Changes...' : 'Update Details'}
            </button>
          </form>
        </Card>

        {/* Account Control Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Account Status Controls</CardTitle>
          </CardHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                Reason for Status Update / Action Note
              </label>
              <textarea
                className="form-input"
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Provide a reason for deactivation, check-out, de-boarding, or removal..."
                style={{ minHeight: '80px', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
              {student.status === 'active' ? (
                <>
                  <button
                    onClick={() => handleAccountAction('deactivate')}
                    disabled={loading}
                    style={{
                      background: '#b45309',
                      color: 'white',
                      border: 'none',
                      padding: '0.6rem',
                      borderRadius: '0.5rem',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <ShieldAlert size={14} /> Deactivate (Check-out)
                  </button>
                  <button
                    onClick={() => handleAccountAction('remove')}
                    disabled={loading}
                    style={{
                      background: '#dc2626',
                      color: 'white',
                      border: 'none',
                      padding: '0.6rem',
                      borderRadius: '0.5rem',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <Trash2 size={14} /> Remove Account
                  </button>
                </>
              ) : (
                <button
                  onClick={() => handleAccountAction('activate')}
                  disabled={loading}
                  style={{
                    background: '#1a7f4e',
                    color: 'white',
                    border: 'none',
                    padding: '0.6rem',
                    borderRadius: '0.5rem',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem',
                    gridColumn: 'span 2'
                  }}
                >
                  <ShieldCheck size={14} /> Reactivate Student Account
                </button>
              )}
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', margin: 0, display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
              <Info size={12} /> Deactivating vacates the bed immediately and marks checkout time.
            </p>
          </div>
        </Card>
      </div>

      {/* Visitor Requests Card */}
      <Card>
        <CardHeader>
          <CardTitle>Visitor Approval Management</CardTitle>
        </CardHeader>
        {visitorsList.length === 0 ? (
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem', textAlign: 'center', padding: '1.5rem 0' }}>
            No visitor entry requests submitted by this resident.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--surface-low)', color: 'var(--on-surface-variant)' }}>
                  <th style={{ padding: '0.5rem' }}>Visitor Details</th>
                  <th style={{ padding: '0.5rem' }}>Relation</th>
                  <th style={{ padding: '0.5rem' }}>Time Range</th>
                  <th style={{ padding: '0.5rem' }}>Status</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visitorsList.map(v => (
                  <tr key={v.id} style={{ borderBottom: '1px solid rgba(0,0,0,0.02)' }}>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <p style={{ fontWeight: 600 }}>{v.visitorName}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>{v.phone}</p>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', textTransform: 'capitalize' }}>{v.relation}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <p style={{ fontSize: '0.75rem' }}><strong>Entry:</strong> {formatDate(v.entryTime)}</p>
                      <p style={{ fontSize: '0.75rem' }}><strong>Exit:</strong> {formatDate(v.exitTime)}</p>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <Badge variant={v.status === 'approved' ? 'paid' : (v.status === 'rejected' ? 'overdue' : 'pending') as any}>
                        {v.status}
                      </Badge>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                      {v.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleVisitorStatus(v.id, 'approved')}
                            style={{
                              background: '#1a7f4e',
                              color: 'white',
                              border: 'none',
                              padding: '0.3rem 0.6rem',
                              borderRadius: '0.25rem',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.2rem'
                            }}
                          >
                            <Check size={12} /> Approve
                          </button>
                          <button
                            onClick={() => handleVisitorStatus(v.id, 'rejected')}
                            style={{
                              background: '#dc2626',
                              color: 'white',
                              border: 'none',
                              padding: '0.3rem 0.6rem',
                              borderRadius: '0.25rem',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.2rem'
                            }}
                          >
                            <X size={12} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', fontStyle: 'italic' }}>
                          Resolved
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Room & Bed Transfer Log History */}
      <Card>
        <CardHeader>
          <CardTitle>Room & Bed Transfer History Log</CardTitle>
        </CardHeader>
        {(!student.roomTransfers || student.roomTransfers.length === 0) ? (
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem', textAlign: 'center', padding: '1.5rem 0' }}>
            No room transfer logs recorded for this resident.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {student.roomTransfers.map((log) => (
              <div
                key={log.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  padding: '1rem',
                  background: 'var(--surface-low)',
                  borderRadius: '0.75rem',
                  border: '1px solid var(--surface-container)'
                }}
              >
                <Calendar size={16} style={{ color: 'var(--primary)', marginTop: '0.15rem' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                      {log.fromRoom ? `Room ${log.fromRoom.roomNumber} (Bed ${log.fromBed || '?'})` : 'Unassigned'}
                    </span>
                    <ChevronRight size={14} style={{ color: 'var(--outline)' }} />
                    <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--primary)' }}>
                      {log.toRoom ? `Room ${log.toRoom.roomNumber} (Bed ${log.toBed || '?'})` : 'Deboarded'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>
                    Transfer Date: {formatDate(log.transferDate)}
                  </p>
                  {log.reason && (
                    <p style={{ fontSize: '0.75rem', color: 'var(--on-surface)', marginTop: '0.4rem', fontStyle: 'italic', background: 'white', padding: '0.4rem 0.6rem', borderRadius: '0.375rem', border: '1px dashed var(--surface-container)' }}>
                      Reason: "{log.reason}"
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
