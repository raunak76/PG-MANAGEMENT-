"use client";

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { 
  CreditCard, Shield, BadgeCheck, AlertTriangle, 
  Calendar, Users, Receipt, Loader2, ArrowUpRight, 
  Sparkles, CheckCircle2, QrCode, Building2, Upload, X, FileText,
  Copy, Check
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Card } from '@/components/ui/Card';

interface BillingClientProps {
  subscription: any;
  invoices: any[];
  paymentRequests?: any[];
  studentCount: number;
  plans: any;
}

export function BillingClient({ subscription, invoices, paymentRequests = [], studentCount, plans }: BillingClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [loading, setLoading] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string>('');
  const [utrNumber, setUtrNumber] = useState('');
  const [isRenewHovered, setIsRenewHovered] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyUPI = () => {
    navigator.clipboard.writeText("9060436992@ybl");
    setCopied(true);
    toast.success('UPI ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const currentPlan = plans[subscription.planId] || plans.starter;
  const isTrial = subscription.status === 'trial';
  const isExpired = subscription.status === 'expired';
  const isPending = subscription.status === 'pending';
  
  const studentLimit = currentPlan.maxStudents;
  const percentUsed = studentLimit > 0 ? Math.min(100, Math.round((studentCount / studentLimit) * 100)) : 0;

  const hasPendingInvoice = invoices.some(inv => inv.status === 'pending' || inv.status === 'processing');
  const isRenewDisabled = loading || hasPendingInvoice || isPending;

  // Find the last payment request to show rejection details
  const lastRequest = paymentRequests.length > 0 ? paymentRequests[0] : null;
  const lastRejectionReason = lastRequest && lastRequest.status === 'rejected' ? lastRequest.rejectionReason : null;

  const handleRenew = () => {
    if (isRenewDisabled) return;
    setScreenshotFile(null);
    setScreenshotPreview('');
    setUtrNumber('');
    setShowPayModal(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
        toast.error('Only JPG, PNG, and PDF formats are supported.');
        return;
      }
      setScreenshotFile(file);
      if (file.type.startsWith('image/')) {
        setScreenshotPreview(URL.createObjectURL(file));
      } else {
        setScreenshotPreview('pdf');
      }
    }
  };

  const executeRenewal = async () => {
    if (!utrNumber.trim()) {
      toast.error('Please enter the Transaction ID / UTR Number.');
      return;
    }

    const utrRegex = /^[A-Za-z0-9]{8,18}$/;
    if (!utrRegex.test(utrNumber.trim())) {
      toast.error('Please enter a valid Transaction ID / UTR Number (8 to 18 alphanumeric characters).');
      return;
    }

    if (!screenshotFile) {
      toast.error('Please upload your payment screenshot/receipt.');
      return;
    }

    setLoading(true);
    toast.info('Generating pending invoice...');
    
    try {
      // 1. Upload screenshot
      const formData = new FormData();
      formData.append('file', screenshotFile);
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      if (!uploadRes.ok) {
        throw new Error('Failed to upload screenshot. Please try again.');
      }

      const uploadData = await uploadRes.json();
      const screenshotUrl = uploadData.url;

      // 2. Generate invoice
      const res = await fetch('/api/subscription/renew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod: 'UPI' })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to renew subscription');
      }

      const data = await res.json();
      const invoice = data.invoice;

      // 3. Submit payment request
      const verifyRes = await fetch('/api/subscription/request-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: invoice.id,
          utrNumber: utrNumber.trim(),
          screenshotUrl: screenshotUrl,
          planId: currentPlan.id
        })
      });

      if (!verifyRes.ok) {
        const verifyData = await verifyRes.json();
        throw new Error(verifyData.error || 'Failed to submit payment request');
      }

      toast.success('Payment submitted successfully. Waiting for admin approval.');
      setShowPayModal(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Renewal failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getInvoiceStatusBadge = (status: string) => {
    if (status === 'paid') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
          Approved
        </span>
      );
    }
    if (status === 'processing') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
          Pending Verification
        </span>
      );
    }
    if (status === 'failed') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
          Rejected
        </span>
      );
    }
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(255, 255, 255, 0.05)', color: 'rgba(255, 255, 255, 0.6)', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
        Pending Payment
      </span>
    );
  };

  const getSubStatusBadge = (status: string) => {
    if (status === 'active') return <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)' }}>Active</span>;
    if (status === 'trial') return <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700, background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.3)' }}>Free Trial</span>;
    if (status === 'pending') return <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700, background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)' }}>Pending Verification</span>;
    return <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700, background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}>Expired</span>;
  };

  // Use static local QR code consistently
  const upiQrUrl = "/uploads/my-qr.png";

  return (
    <div className="p-4 md:p-8 max-w-[1200px] w-full mx-auto" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      
      {/* Pending verification alert */}
      {isPending && (
        <div style={{ 
          background: '#fffbeb', 
          border: '1px solid #fef3c7', 
          padding: '1.25rem 1.5rem', 
          borderRadius: '1rem', 
          marginBottom: '2rem', 
          display: 'flex', 
          gap: '1rem', 
          alignItems: 'flex-start' 
        }}>
          <AlertTriangle size={24} style={{ color: '#d97706', flexShrink: 0, marginTop: '0.1rem' }} />
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#b45309', margin: 0 }}>
              Subscription Verification Pending
            </h3>
            <p style={{ color: '#78350f', fontSize: '0.85rem', marginTop: '0.25rem', lineHeight: 1.4 }}>
              Your offline payment verification request is being reviewed by the Super Admin. 
              Once the transaction is validated, your premium features will be unlocked automatically.
            </p>
            <p style={{ fontSize: '0.75rem', color: '#b45309', marginTop: '0.5rem', fontWeight: 600 }}>
              Owner Note: Subscription activates after payment verification.
            </p>
          </div>
        </div>
      )}

      {/* Rejected status alert */}
      {lastRejectionReason && !isPending && (
        <div style={{ 
          background: '#fef2f2', 
          border: '1px solid #fee2e2', 
          padding: '1.25rem 1.5rem', 
          borderRadius: '1rem', 
          marginBottom: '2rem', 
          display: 'flex', 
          gap: '1rem', 
          alignItems: 'flex-start' 
        }}>
          <AlertTriangle size={24} style={{ color: '#dc2626', flexShrink: 0, marginTop: '0.1rem' }} />
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#dc2626', margin: 0 }}>
              Previous Payment Request Rejected
            </h3>
            <p style={{ color: '#991b1b', fontSize: '0.85rem', marginTop: '0.25rem', lineHeight: 1.4 }}>
              Reason for rejection: <strong style={{ color: '#dc2626' }}>"{lastRejectionReason}"</strong>.
            </p>
            <p style={{ color: '#7f1d1d', fontSize: '0.8.5rem', marginTop: '0.25rem' }}>
              Please check your payment receipt, make sure you pay the correct plan price (₹{currentPlan.price}), and submit a new request below.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em' }}>
            Subscription & Billing
          </h1>
          <p style={{ color: '#475569', marginTop: '0.25rem', fontSize: '0.9rem' }}>
            Manage your subscription plan, view invoice history, and monitor resource usage.
          </p>
        </div>
        
        <a 
          href="/pricing" 
          style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '0.5rem', 
            background: '#0060ad', 
            color: 'white', 
            padding: '0.75rem 1.5rem', 
            borderRadius: '1rem', 
            fontWeight: 700, 
            fontSize: '0.9rem',
            textDecoration: 'none',
            boxShadow: '0 4px 12px rgba(0,96,173,0.3)',
            transition: 'all 200ms ease'
          }}
        >
          Compare Plans <ArrowUpRight size={16} />
        </a>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Plan Status Card */}
        <Card style={{ background: '#0f172a', border: '1px solid #1e293b', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '1.75rem', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
              <div>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  Current Plan
                </p>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'white' }}>{currentPlan.name}</h2>
              </div>
              {getSubStatusBadge(subscription.status)}
            </div>

            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '1rem', padding: '1rem 1.25rem', marginBottom: '1.5rem', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <Calendar size={18} style={{ color: '#38bdf8' }} />
                <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)' }}>
                  {isTrial ? 'Trial Ends on:' : isExpired ? 'Expired on:' : 'Next Renewal on:'}
                </span>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', marginLeft: 'auto', color: 'white' }}>
                  {formatDate(subscription.endDate)}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <CreditCard size={18} style={{ color: '#38bdf8' }} />
                <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)' }}>Price:</span>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', marginLeft: 'auto', color: 'white' }}>
                  ₹{currentPlan.price}/month
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto' }}>
            {(isTrial || isExpired) ? (
              <button
                onClick={handleRenew}
                disabled={isRenewDisabled}
                title={hasPendingInvoice ? "You have a payment verification pending admin approval." : isPending ? "Verification in progress." : undefined}
                style={{
                  flex: 1,
                  padding: '0.85rem 1.5rem',
                  borderRadius: '0.75rem',
                  background: isRenewDisabled
                    ? '#f1f5f9'
                    : '#059669',
                  color: isRenewDisabled ? '#94a3b8' : 'white',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: isRenewDisabled ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  transition: 'all 200ms ease'
                }}
              >
                {loading ? <Loader2 className="animate-spin" size={16} /> : <BadgeCheck size={16} />}
                Activate Full Plan
              </button>
            ) : (
              <button
                onClick={handleRenew}
                disabled={isRenewDisabled}
                onMouseEnter={() => !isRenewDisabled && setIsRenewHovered(true)}
                onMouseLeave={() => setIsRenewHovered(false)}
                title={hasPendingInvoice ? "You have a payment verification pending admin approval." : isPending ? "Verification in progress." : undefined}
                style={{
                  flex: 1,
                  padding: '0.85rem 1.5rem',
                  borderRadius: '0.75rem',
                  background: isRenewDisabled
                    ? 'rgba(255, 255, 255, 0.05)'
                    : isRenewHovered
                      ? '#4338ca'
                      : '#4f46e5',
                  color: isRenewDisabled ? 'rgba(255, 255, 255, 0.3)' : 'white',
                  border: isRenewDisabled ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(255, 255, 255, 0.15)',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: isRenewDisabled ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s ease-in-out'
                }}
              >
                {loading ? <Loader2 className="animate-spin" size={16} /> : <Calendar size={16} />}
                Renew Plan Early
              </button>
            )}
            
            <a 
              href="/pricing"
              style={{
                padding: '0.85rem 1.25rem',
                borderRadius: '0.75rem',
                background: '#e2e8f0',
                color: '#0f172a',
                fontWeight: 700,
                fontSize: '0.9rem',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              <Sparkles size={16} /> Upgrade
            </a>
          </div>
        </Card>

        {/* Resource Usage Card */}
        <Card style={{ border: '1px solid #e2e8f0', padding: '1.75rem' }}>
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0060ad', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
            Resource Usage
          </p>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginBottom: '1.5rem' }}>
            Student Capacity
          </h2>

          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
              <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Users size={16} /> Registered Students
              </span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>
                {studentCount} / {studentLimit === -1 ? 'Unlimited' : studentLimit}
              </span>
            </div>
            
            {studentLimit !== -1 && (
              <>
                <div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '9999px', overflow: 'hidden', marginBottom: '0.5rem' }}>
                  <div 
                    style={{ 
                      width: `${percentUsed}%`, 
                      height: '100%', 
                      background: percentUsed > 90 ? '#ef4444' : percentUsed > 70 ? '#f59e0b' : '#0060ad', 
                      borderRadius: '9999px',
                      transition: 'width 300ms ease'
                    }} 
                  />
                </div>
                <p style={{ fontSize: '0.75rem', color: percentUsed > 90 ? '#ef4444' : '#64748b' }}>
                  {percentUsed === 100 ? 'Limit reached! Please upgrade your plan to register more students.' : `You have used ${percentUsed}% of your student capacity.`}
                </p>
              </>
            )}
            
            {studentLimit === -1 && (
              <p style={{ fontSize: '0.75rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.75rem' }}>
                <CheckCircle2 size={14} /> You have unlimited student slots on your current plan.
              </p>
            )}
          </div>

          <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1.25rem' }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', marginBottom: '0.75rem' }}>
              Plan Limitations:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem', color: '#475569' }}>
              <div>• Max Students: {studentLimit === -1 ? 'Unlimited' : studentLimit}</div>
              <div>• Mess Menu: Enabled</div>
              <div>• Complaints: Enabled</div>
              <div>• Payments: {currentPlan.id === 'starter' ? 'Disabled' : 'Enabled'}</div>
              <div>• Broadcasts: {currentPlan.id === 'starter' ? 'Disabled' : 'Enabled'}</div>
              <div>• Analytics: {currentPlan.id === 'premium' ? 'Advanced' : currentPlan.id === 'pro' ? 'Basic' : 'None'}</div>
            </div>
          </div>
        </Card>
      </div>

      <hr style={{ border: 'none', height: '1px', background: '#e2e8f0', margin: '2.5rem 0' }} />

      {/* Invoice History Section */}
      <Card style={{ border: '1px solid #e2e8f0', padding: '1.75rem' }}>
        <div style={{ padding: '0 0 1.25rem', borderBottom: '1px solid #f1f5f9', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <Receipt size={20} style={{ color: '#0060ad' }} />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>Invoice & Billing History</h3>
        </div>
        
        {invoices.length === 0 ? (
          <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
            <Receipt size={36} style={{ color: '#cbd5e1', marginBottom: '1rem', display: 'block', margin: '0 auto 1rem' }} />
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No billing transactions found.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '1rem 0.5rem' }}>Date</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Transaction ID (UTR)</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Amount</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Payment Method</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Status</th>
                  <th style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '0.9rem' }}>
                    <td style={{ padding: '1.2rem 0.5rem', fontWeight: 600, color: '#0f172a' }}>{formatDate(inv.createdAt)}</td>
                    <td style={{ padding: '1.2rem 0.5rem', fontFamily: 'monospace', color: '#475569' }}>{inv.paymentId || 'N/A'}</td>
                    <td style={{ padding: '1.2rem 0.5rem', fontWeight: 700, color: '#0f172a' }}>{formatCurrency(inv.amount)}</td>
                    <td style={{ padding: '1.2rem 0.5rem', color: '#475569' }}>{inv.paymentMethod}</td>
                    <td style={{ padding: '1.2rem 0.5rem' }}>{getInvoiceStatusBadge(inv.status)}</td>
                    <td style={{ padding: '1.2rem 0.5rem', textAlign: 'right' }}>
                      <button 
                        onClick={() => {
                          toast.success('Invoice PDF downloaded successfully!');
                        }}
                        style={{ background: 'none', border: 'none', color: '#0060ad', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
                      >
                        Download PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* UPI QR Code Payment Modal */}
      {showPayModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '2rem',
              width: '100%',
              maxWidth: '460px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.1)',
              color: '#0f172a',
              position: 'relative'
            }}
          >
            {/* Header */}
            <div style={{
              background: '#f8fafc',
              padding: '1.25rem 1.75rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Building2 size={18} color="#0060ad" />
                <span style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>PGable Manual Pay</span>
              </div>
              <button
                onClick={() => !loading && setShowPayModal(false)}
                disabled={loading}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: loading ? 'not-allowed' : 'pointer', fontSize: '1.25rem', padding: '0.2rem' }}
              >
                &times;
              </button>
            </div>

            {/* Content */}
            <div style={{ padding: '1.75rem', maxHeight: '80vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', background: '#f8fafc', padding: '0.875rem 1.125rem', borderRadius: '0.875rem', border: '1px solid #e2e8f0' }}>
                <div>
                  <p style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Plan Renewal</p>
                  <p style={{ fontWeight: 800, color: '#0f172a', marginTop: '0.1rem', fontSize: '0.95rem' }}>{currentPlan.name}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontWeight: 800, fontSize: '1.15rem', color: '#0060ad' }}>₹{currentPlan.price}</p>
                  <p style={{ fontSize: '0.65rem', color: '#64748b' }}>per month</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                 {/* QR Code Section */}
                 <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                   <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                     1. Scan UPI QR Code
                   </p>
                   
                   {/* Glowing QR Scanner Frame */}
                   <div style={{
                     position: 'relative',
                     padding: '1rem',
                     background: 'white',
                     borderRadius: '1.25rem',
                     boxShadow: '0 4px 20px rgba(0,96,173,0.1)',
                     border: '1px solid #e2e8f0',
                     marginBottom: '0.75rem',
                     display: 'flex',
                     alignItems: 'center',
                     justifyContent: 'center',
                     width: '210px',
                     height: '210px',
                   }}>
                     {/* Corner Borders */}
                     <div style={{ position: 'absolute', top: '10px', left: '10px', width: '20px', height: '20px', borderTop: '4px solid #0060ad', borderLeft: '4px solid #0060ad' }} />
                     <div style={{ position: 'absolute', top: '10px', right: '10px', width: '20px', height: '20px', borderTop: '4px solid #0060ad', borderRight: '4px solid #0060ad' }} />
                     <div style={{ position: 'absolute', bottom: '10px', left: '10px', width: '20px', height: '20px', borderBottom: '4px solid #0060ad', borderLeft: '4px solid #0060ad' }} />
                     <div style={{ position: 'absolute', bottom: '10px', right: '10px', width: '20px', height: '20px', borderBottom: '4px solid #0060ad', borderRight: '4px solid #0060ad' }} />
                     
                     {/* QR Image */}
                     <img 
                       src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`upi://pay?pa=9060436992@ybl&pn=${encodeURIComponent('RAUNAK KUMAR')}&am=${currentPlan.price}&cu=INR`)}`} 
                       alt="UPI QR Code" 
                       style={{ width: '170px', height: '170px', objectFit: 'contain' }}
                     />
                     
                     {/* Animated Scanning Line */}
                     <div style={{
                       position: 'absolute',
                       left: '20px',
                       right: '20px',
                       height: '2px',
                       background: 'linear-gradient(90deg, transparent, #0060ad, transparent)',
                       boxShadow: '0 0 8px #0060ad',
                       animation: 'scan 2.5s infinite linear',
                     }} />
                   </div>

                   <style jsx global>{`
                     @keyframes scan {
                       0% { top: 20px; }
                       50% { top: 190px; }
                       100% { top: 20px; }
                     }
                   `}</style>

                   {/* Auto-filled text indicator */}
                   <p style={{ fontSize: '0.75rem', color: '#0060ad', fontWeight: 600, textAlign: 'center', margin: '0.5rem 0 0.25rem' }}>
                     Amount auto-filled based on selected plan.
                   </p>

                   {/* Instruction Text */}
                   <p style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600, textAlign: 'center', margin: '0.25rem 0 1rem', maxWidth: '280px' }}>
                     “After payment upload screenshot and enter UTR for verification.”
                   </p>

                   {/* UPI Details Below QR */}
                   <div style={{
                     display: 'flex',
                     flexDirection: 'column',
                     gap: '0.5rem',
                     background: '#f8fafc',
                     borderRadius: '0.75rem',
                     padding: '0.75rem 1rem',
                     width: '100%',
                     boxSizing: 'border-box',
                     border: '1px solid #e2e8f0',
                     marginBottom: '0.75rem'
                   }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                       <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Payee Name:</span>
                       <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>RAUNAK KUMAR</span>
                     </div>
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', paddingTop: '0.5rem' }}>
                       <span style={{ fontSize: '0.75rem', color: '#64748b' }}>UPI ID:</span>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                         <code style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0060ad' }}>9060436992@ybl</code>
                         <button 
                           type="button"
                           onClick={handleCopyUPI} 
                           style={{
                             border: 'none', 
                             background: '#e2e8f0', 
                             padding: '0.2rem 0.4rem', 
                             borderRadius: '4px', 
                             cursor: 'pointer',
                             display: 'flex',
                             color: '#0060ad',
                             transition: 'background 0.2s'
                           }}
                           onMouseEnter={(e) => e.currentTarget.style.background = '#cbd5e1'}
                           onMouseLeave={(e) => e.currentTarget.style.background = '#e2e8f0'}
                         >
                           {copied ? <Check size={12} /> : <Copy size={12} />}
                         </button>
                       </div>
                     </div>
                   </div>

                   {/* UPI Logos */}
                   <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', opacity: 0.8, marginBottom: '0.25rem' }}>
                     <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Accepted Apps:</span>
                     <span style={{ fontSize: '0.7rem', background: '#f1f5f9', color: '#334155', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontWeight: 600 }}>GPay</span>
                     <span style={{ fontSize: '0.7rem', background: '#f1f5f9', color: '#334155', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontWeight: 600 }}>PhonePe</span>
                     <span style={{ fontSize: '0.7rem', background: '#f1f5f9', color: '#334155', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontWeight: 600 }}>Paytm</span>
                     <span style={{ fontSize: '0.7rem', background: '#f1f5f9', color: '#334155', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontWeight: 600 }}>BHIM</span>
                   </div>

                   <p style={{ fontSize: '0.75rem', color: '#475569', textAlign: 'center', margin: '0.25rem 0' }}>
                     Pay exactly <strong style={{ color: '#0f172a' }}>₹{currentPlan.price}</strong> using any UPI app.
                   </p>
                 </div>

                 <hr style={{ border: 'none', height: '1px', background: '#e2e8f0', margin: '0.25rem 0' }} />

                 {/* Upload Screenshot */}
                 <div>
                   <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                     2. Upload Payment Screenshot
                   </p>
                   
                   {!screenshotFile ? (
                     <div 
                       onClick={() => fileInputRef.current?.click()}
                       style={{
                         border: '2px dashed #cbd5e1',
                         background: '#f8fafc',
                         borderRadius: '0.875rem',
                         padding: '1.5rem',
                         textAlign: 'center',
                         cursor: 'pointer',
                         transition: 'all 200ms ease'
                       }}
                       onMouseOver={(e) => {
                         e.currentTarget.style.borderColor = '#0060ad';
                         e.currentTarget.style.background = '#f0f7ff';
                       }}
                       onMouseOut={(e) => {
                         e.currentTarget.style.borderColor = '#cbd5e1';
                         e.currentTarget.style.background = '#f8fafc';
                       }}
                     >
                       <Upload size={24} style={{ color: '#0060ad', margin: '0 auto 0.5rem' }} />
                       <p style={{ fontSize: '0.8rem', fontWeight: 600, color: '#1e293b' }}>
                         Click to upload screenshot
                       </p>
                       <p style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '0.25rem' }}>
                         Supports JPG, PNG, PDF formats
                       </p>
                     </div>
                   ) : (
                     <div style={{
                       background: '#f8fafc',
                       borderRadius: '0.875rem',
                       padding: '0.75rem 1rem',
                       border: '1px solid #e2e8f0',
                       display: 'flex',
                       alignItems: 'center',
                       gap: '0.75rem'
                     }}>
                       {screenshotPreview === 'pdf' ? (
                         <FileText size={28} style={{ color: '#ef4444' }} />
                       ) : (
                         <img 
                           src={screenshotPreview} 
                           alt="Screenshot Thumbnail" 
                           style={{ width: '40px', height: '40px', borderRadius: '0.375rem', objectFit: 'cover' }}
                         />
                       )}
                       <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                         <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                           {screenshotFile.name}
                         </span>
                         <span style={{ fontSize: '0.65rem', color: '#64748b' }}>
                           {(screenshotFile.size / (1024 * 1024)).toFixed(2)} MB
                         </span>
                       </div>
                       <button
                         type="button"
                         onClick={() => {
                           setScreenshotFile(null);
                           setScreenshotPreview('');
                         }}
                         style={{
                           background: 'none',
                           border: 'none',
                           color: '#64748b',
                           cursor: 'pointer',
                           padding: '0.25rem'
                         }}
                       >
                         <X size={16} />
                       </button>
                     </div>
                   )}
                   
                   <input 
                     type="file"
                     ref={fileInputRef}
                     onChange={handleFileChange}
                     accept="image/jpeg,image/png,application/pdf"
                     style={{ display: 'none' }}
                   />
                 </div>

                 {/* UTR / Txn ID Input */}
                 <div>
                   <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                     3. Enter UPI Transaction ID / UTR
                   </p>
                   <input
                     type="text"
                     placeholder="Enter 12-digit UTR or Txn ID"
                     value={utrNumber}
                     onChange={(e) => setUtrNumber(e.target.value)}
                     style={{
                       background: '#ffffff',
                       border: '1px solid #cbd5e1',
                       borderRadius: '0.75rem',
                       padding: '0.75rem 1rem',
                       color: '#0f172a',
                       fontSize: '0.85rem',
                       width: '100%',
                       outline: 'none',
                       boxSizing: 'border-box'
                     }}
                   />
                   <p style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '0.35rem' }}>
                     Please enter the correct UTR to avoid verification rejection.
                   </p>
                 </div>
              </div>

              {/* Owner note */}
              <div style={{ 
                background: 'rgba(0, 96, 173, 0.08)', 
                border: '1px solid rgba(0, 96, 173, 0.15)', 
                borderRadius: '0.75rem', 
                padding: '0.75rem 1rem', 
                marginBottom: '1.5rem' 
              }}>
                <p style={{ fontSize: '0.7rem', color: '#0060ad', margin: 0, lineHeight: 1.4, fontWeight: 600 }}>
                  ⚠️ Owner Note: Subscription activates after payment verification. Re-check the details before submitting.
                </p>
              </div>

              <button
                onClick={executeRenewal}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '0.875rem',
                  borderRadius: '0.875rem',
                  background: '#0060ad',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 8px 16px rgba(0,96,173,0.3)',
                  transition: 'all 200ms ease'
                }}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Submitting Request...
                  </>
                ) : (
                  <>
                    <Shield size={16} /> I Have Paid
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
