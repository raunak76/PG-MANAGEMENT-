'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { CreditCard, TrendingUp, Clock, AlertCircle, QrCode, FileText, ExternalLink, Settings, Eye, CheckCircle2, XCircle } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { toast } from 'sonner';

interface Student {
  name: string;
  email: string | null;
  studentId: string;
}

interface Room {
  roomNumber: string;
}

interface Payment {
  id: string;
  studentId: string;
  roomId: string | null;
  amount: number;
  type: string;
  status: string;
  month: string | null;
  paymentMethod: string | null;
  utrNumber: string | null;
  screenshotUrl: string | null;
  adminNote: string | null;
  dueDate: string | Date | null;
  paidDate: string | Date | null;
  receiptNumber: string | null;
  notes: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  student?: Student | null;
  room?: Room | null;
}

interface UpiConfig {
  upiId: string;
  payeeName: string;
  instructions: string;
}

interface AdminPaymentsManagerProps {
  initialPayments: Payment[];
  initialUpiConfig: UpiConfig;
  planId?: string;
}

export default function AdminPaymentsManager({
  initialPayments,
  initialUpiConfig,
  planId = 'free',
}: AdminPaymentsManagerProps) {
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  
  // UPI Config edit state
  const [upiConfig, setUpiConfig] = useState<UpiConfig>(initialUpiConfig);
  const [editUpiId, setEditUpiId] = useState(initialUpiConfig.upiId);
  const [editPayeeName, setEditPayeeName] = useState(initialUpiConfig.payeeName);
  const [editInstructions, setEditInstructions] = useState(initialUpiConfig.instructions);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [showConfigPanel, setShowConfigPanel] = useState(false);

  // Tab Filtering
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // Review Modal state
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Save UPI configurations
  const handleSaveUpiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);

    try {
      const response = await fetch('/api/admin/payment-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          upiId: editUpiId,
          payeeName: editPayeeName,
          instructions: editInstructions
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update config');
      }

      const data = await response.json();
      setUpiConfig(data.config);
      setShowConfigPanel(false);
      toast.success('UPI Payment configurations updated successfully!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update payment configurations.');
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Process Approval/Rejection action
  const handleUpdateStatus = async (status: 'approved' | 'rejected') => {
    if (!selectedPayment) return;
    setIsProcessing(true);

    try {
      const response = await fetch(`/api/admin/payments/${selectedPayment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          adminNote: adminNote.trim()
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update payment');
      }

      const data = await response.json();

      // Update local state list instantly
      setPayments((prev) =>
        prev.map((p) => (p.id === selectedPayment.id ? { ...p, ...data.payment } : p))
      );

      toast.success(`Payment successfully marked as ${status}!`);
      setSelectedPayment(null);
      setAdminNote('');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update payment status.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Receipt PDF Printer
  const handlePrintReceipt = (payment: Payment) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Popup blocker prevented receipt opening');
      return;
    }
    const studentName = payment.student?.name || 'Resident';
    const studentId = payment.student?.studentId || 'N/A';
    const roomNumber = payment.room?.roomNumber || 'No Room Assigned';

    printWindow.document.write(`
      <html>
        <head>
          <title>PGable Receipt - \${payment.receiptNumber || 'N/A'}</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
            .receipt-box { max-width: 600px; margin: auto; border: 1px solid #e2e8f0; padding: 40px; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
            .logo { font-size: 26px; font-weight: 800; color: #0060ad; margin-bottom: 5px; text-align: center; }
            .subtitle { text-align: center; color: #64748b; font-size: 14px; margin-bottom: 30px; font-weight: 500; }
            .header { border-bottom: 2px solid #0060ad; padding-bottom: 15px; margin-bottom: 25px; }
            .title { font-size: 18px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; }
            .receipt-meta { font-size: 12px; color: #64748b; margin-top: 6px; display: flex; justify-content: space-between; }
            .row { display: flex; justify-content: space-between; margin-bottom: 14px; font-size: 15px; line-height: 1.5; }
            .label { color: #64748b; font-weight: 500; }
            .value { font-weight: 600; color: #0f172a; }
            .total { font-size: 22px; font-weight: 900; color: #0060ad; border-top: 1px solid #e2e8f0; padding-top: 15px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px; }
            @media print {
              body { padding: 0; }
              .receipt-box { border: none; box-shadow: none; padding: 20px; }
            }
          </style>
        </head>
        <body>
          <div class="receipt-box">
            <div class="logo">PGable PG Residence</div>
            <div class="subtitle">Premium Student Accommodations</div>
            <div class="header">
              <div class="title">Official Payment Receipt</div>
              <div class="receipt-meta">
                <span>Receipt No: \${payment.receiptNumber || 'N/A'}</span>
                <span>Date: \${new Date(payment.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
            <div class="row">
              <div class="label">Resident Name</div>
              <div class="value">\${studentName}</div>
            </div>
            <div class="row">
              <div class="label">Resident Student ID</div>
              <div class="value">\${studentId}</div>
            </div>
            <div class="row">
              <div class="label">Assigned Room</div>
              <div class="value">Room \${roomNumber}</div>
            </div>
            <div class="row">
              <div class="label">Bill Category</div>
              <div class="value">\${payment.type}</div>
            </div>
            <div class="row">
              <div class="label">Month Coverage</div>
              <div class="value">\${payment.month || 'N/A'}</div>
            </div>
            <div class="row">
              <div class="label">Transaction Reference UTR</div>
              <div class="value">\${payment.utrNumber || 'N/A'}</div>
            </div>
            <div class="row total">
              <div class="label">Amount Settled</div>
              <div class="value">₹\${payment.amount.toLocaleString('en-IN')}</div>
            </div>
            <div style="margin-top: 30px; display: flex; justify-content: space-between; align-items: flex-end;">
              <div style="text-align: left;">
                <p style="font-size: 11px; color: #94a3b8; margin: 0;">Issued By: PGable PG Office</p>
              </div>
              <div style="text-align: right;">
                <div style="border-bottom: 1px dashed #64748b; width: 160px; margin-bottom: 5px; margin-left: auto;"></div>
                <p style="font-size: 11px; color: #64748b; margin: 0; font-weight: 600;">Authorized Signatory</p>
              </div>
            </div>
            <div class="footer">
              <p>Thank you for choosing PGable Residence!</p>
              <p>This is a digitally generated receipt representing valid payment.</p>
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
    toast.success('Generated print receipt successfully!');
  };

  const handleExportCSV = () => {
    if (planId !== 'premium') {
      toast.error('Premium Plan Upgrade Required: Exporting database ledgers is a Premium smart ERP feature.');
      return;
    }
    
    let csv = 'data:text/csv;charset=utf-8,';
    csv += 'Transaction ID,Student ID,Student Name,Room,Month,Amount,Payment Method,UTR Number,Status,Date\n';
    
    filteredPayments.forEach(p => {
      csv += `${p.id},${p.student?.studentId || 'N/A'},"${p.student?.name || 'Unknown'}",${p.room?.roomNumber || 'N/A'},${p.month || 'N/A'},${p.amount},${p.paymentMethod || 'UPI'},${p.utrNumber || 'N/A'},${p.status},${new Date(p.createdAt).toLocaleDateString()}\n`;
    });

    const encodedUri = encodeURI(csv);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `PGable_Payments_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Payments ledger exported successfully!');
  };

  const handlePrintLedger = () => {
    if (planId !== 'premium') {
      toast.error('Premium Plan Upgrade Required: Exporting database ledgers is a Premium smart ERP feature.');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Popup blocker prevented ledger opening');
      return;
    }

    let rowsHtml = '';
    filteredPayments.forEach(p => {
      rowsHtml += `
        <tr>
          <td>${p.student?.name || 'Unknown'} (${p.student?.studentId || 'N/A'})</td>
          <td>Room ${p.room?.roomNumber || 'N/A'}</td>
          <td>${p.month || 'N/A'}</td>
          <td>₹${p.amount.toLocaleString('en-IN')}</td>
          <td>${p.paymentMethod || 'UPI'}</td>
          <td>${p.utrNumber || 'N/A'}</td>
          <td>${p.status.toUpperCase()}</td>
          <td>${new Date(p.createdAt).toLocaleDateString()}</td>
        </tr>
      `;
    });

    printWindow.document.write(`
      <html>
        <head>
          <title>PGable Payments Ledger</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; padding: 30px; color: #1e293b; }
            h2 { color: #0060ad; margin-bottom: 5px; }
            .header-meta { font-size: 13px; color: #64748b; margin-bottom: 25px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { background: #f8fafc; color: #475569; font-weight: 700; text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1; font-size: 13px; }
            td { padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
            .total-row { font-weight: 800; font-size: 15px; background: #f1f5f9; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <h2>PGable Payments Ledger Report</h2>
          <div class="header-meta">
            Generated on: ${new Date().toLocaleString()}<br/>
            Filter Scope: ${activeTab.toUpperCase()} Payments (${filteredPayments.length} records)
          </div>
          <table>
            <thead>
              <tr>
                <th>Resident</th>
                <th>Room</th>
                <th>Month</th>
                <th>Amount</th>
                <th>Method</th>
                <th>UTR</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
              <tr class="total-row">
                <td colspan="3" style="text-align: right;">Total Amount:</td>
                <td colspan="5">₹${filteredPayments.reduce((sum, p) => sum + p.amount, 0).toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
    toast.success('Generated printable ledger successfully!');
  };

  // Stats calculation
  const totalRevenue = payments
    .filter((p) => p.status === 'paid' || p.status === 'approved')
    .reduce((acc, p) => acc + p.amount, 0);
  
  const pendingCount = payments.filter((p) => p.status === 'pending').length;
  const rejectedCount = payments.filter((p) => p.status === 'rejected' || p.status === 'overdue').length;

  // Filter payments list based on active tab
  const filteredPayments = payments.filter((p) => {
    if (activeTab === 'pending') return p.status === 'pending';
    if (activeTab === 'approved') return p.status === 'approved' || p.status === 'paid';
    if (activeTab === 'rejected') return p.status === 'rejected' || p.status === 'overdue';
    return true;
  });

  const getBadgeVariant = (status: string) => {
    if (status === 'paid' || status === 'approved') return 'approved';
    if (status === 'overdue' || status === 'rejected') return 'rejected';
    return 'pending';
  };

  const getStatusText = (status: string) => {
    if (status === 'approved' || status === 'paid') return 'Approved';
    if (status === 'rejected' || status === 'overdue') return 'Rejected';
    return 'Pending Verification';
  };

  return (
    <div>
      {/* Overview stats cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ background: 'white', borderRadius: '1.25rem', padding: '1.25rem', boxShadow: 'var(--shadow-card)', border: '1px solid rgba(172,179,183,0.15)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ color: '#1a7f4e', background: '#d1fae5', borderRadius: '0.75rem', padding: '0.6rem', display: 'flex' }}><TrendingUp size={22} /></div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Approved Revenue</p>
            <p style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--on-surface)', marginTop: '0.15rem' }}>{formatCurrency(totalRevenue)}</p>
          </div>
        </div>

        <div style={{ background: 'white', borderRadius: '1.25rem', padding: '1.25rem', boxShadow: 'var(--shadow-card)', border: '1px solid rgba(172,179,183,0.15)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ color: '#b45309', background: '#fef3c7', borderRadius: '0.75rem', padding: '0.6rem', display: 'flex' }}><Clock size={22} /></div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pending Verification</p>
            <p style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--on-surface)', marginTop: '0.15rem' }}>{pendingCount} Pending</p>
          </div>
        </div>

        <div style={{ background: 'white', borderRadius: '1.25rem', padding: '1.25rem', boxShadow: 'var(--shadow-card)', border: '1px solid rgba(172,179,183,0.15)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ color: '#a83836', background: '#fee2e2', borderRadius: '0.75rem', padding: '0.6rem', display: 'flex' }}><AlertCircle size={22} /></div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rejected / Overdue</p>
            <p style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--on-surface)', marginTop: '0.15rem' }}>{rejectedCount} Records</p>
          </div>
        </div>

        {/* Config Toggle Card */}
        <div 
          onClick={() => setShowConfigPanel(!showConfigPanel)}
          style={{ 
            background: 'linear-gradient(135deg, var(--primary), var(--primary-light))', 
            borderRadius: '1.25rem', 
            padding: '1.25rem', 
            boxShadow: '0 8px 24px rgba(0, 96, 173, 0.2)', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '1rem',
            cursor: 'pointer',
            color: 'white',
            transition: 'all 200ms ease',
          }}
        >
          <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '0.75rem', padding: '0.6rem', display: 'flex' }}><Settings size={22} /></div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.05em' }}>QR Payment System</p>
            <p style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              Configure UPI Details →
            </p>
          </div>
        </div>

        {/* Export Card */}
        <div 
          style={{ 
            background: 'linear-gradient(135deg, #1e293b, #0f172a)', 
            borderRadius: '1.25rem', 
            padding: '1.25rem', 
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)', 
            display: 'flex', 
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '0.5rem',
            color: 'white',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} style={{ color: '#fbbf24' }} />
            <p style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Export Ledgers</p>
            {planId !== 'premium' && <span style={{ fontSize: '0.65rem', color: '#fbbf24', background: 'rgba(251,191,36,0.1)', padding: '0.05rem 0.25rem', borderRadius: '4px', fontWeight: 800 }}>Premium</span>}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
            <button
              onClick={handleExportCSV}
              style={{
                flex: 1,
                padding: '0.4rem 0.5rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: 'white',
                cursor: 'pointer',
                transition: 'all 200ms'
              }}
            >
              CSV Ledger
            </button>
            <button
              onClick={handlePrintLedger}
              style={{
                flex: 1,
                padding: '0.4rem 0.5rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: 'white',
                cursor: 'pointer',
                transition: 'all 200ms'
              }}
            >
              PDF Ledger
            </button>
          </div>
        </div>
      </div>

      {/* Edit UPI Panel drawer-card */}
      {showConfigPanel && (
        <Card style={{ marginBottom: '2rem', border: '1px solid var(--primary)', background: '#f8fafc' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--surface-low)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
            <h3 style={{ fontWeight: 800, color: 'var(--on-surface)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <QrCode size={18} style={{ color: 'var(--primary)' }} /> Edit UPI Payment Gateway Configurations
            </h3>
            <button 
              onClick={() => setShowConfigPanel(false)}
              style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 700, color: 'var(--outline)' }}
            >
              Close ✕
            </button>
          </div>

          <form onSubmit={handleSaveUpiConfig} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">UPI ID / Address</label>
                <input
                  type="text"
                  placeholder="e.g. pgable@upi"
                  className="form-input"
                  value={editUpiId}
                  onChange={(e) => setEditUpiId(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label">Payee Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. PGable PG Owner"
                  className="form-input"
                  value={editPayeeName}
                  onChange={(e) => setEditPayeeName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Payment Instructions to Students</label>
                <textarea
                  placeholder="Details to show below UPI QR code scanner..."
                  className="form-input"
                  style={{ minHeight: '110px', resize: 'vertical' }}
                  value={editInstructions}
                  onChange={(e) => setEditInstructions(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSavingConfig}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  background: 'var(--primary)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 800,
                  cursor: isSavingConfig ? 'not-allowed' : 'pointer',
                  transition: 'all 200ms ease',
                }}
              >
                {isSavingConfig ? 'Saving configurations...' : '✔ Save UPI Settings'}
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Main interactive payments list */}
      <Card padding="none">
        {/* Table Tab filters */}
        <div style={{ 
          display: 'flex', 
          borderBottom: '1px solid var(--surface-low)', 
          padding: '0.75rem 1.25rem', 
          gap: '1rem',
          background: 'var(--surface-low)',
          borderTopLeftRadius: 'var(--radius-lg)',
          borderTopRightRadius: 'var(--radius-lg)'
        }}>
          {[
            { id: 'all', label: 'All Payments', count: payments.length },
            { id: 'pending', label: '⏳ Pending Review', count: pendingCount },
            { id: 'approved', label: '🟢 Approved', count: payments.filter(p => p.status === 'approved' || p.status === 'paid').length },
            { id: 'rejected', label: '🔴 Rejected', count: rejectedCount },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                border: 'none',
                background: activeTab === tab.id ? 'white' : 'transparent',
                color: activeTab === tab.id ? 'var(--primary)' : 'var(--on-surface-variant)',
                padding: '0.5rem 1rem',
                borderRadius: '0.50rem',
                fontWeight: activeTab === tab.id ? 800 : 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: activeTab === tab.id ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 200ms ease',
              }}
            >
              {tab.label}
              <span style={{ 
                fontSize: '0.75rem', 
                background: activeTab === tab.id ? 'var(--primary-light)' : 'rgba(0,0,0,0.05)', 
                color: activeTab === tab.id ? 'var(--primary)' : 'var(--on-surface-variant)',
                padding: '0.1rem 0.4rem', 
                borderRadius: '4px',
                fontWeight: 700
              }}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Data list table */}
        {filteredPayments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <CreditCard size={48} style={{ color: 'var(--outline-variant)', margin: '0 auto 1rem' }} />
            <p style={{ fontWeight: 700, color: 'var(--on-surface)' }}>No payments found</p>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem' }}>No payment records found under this filter.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Room</th>
                  <th>Month</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>UTR/Transaction</th>
                  <th>Submitted At</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                        <Avatar name={p.student?.name ?? 'Unknown'} size="sm" />
                        <div>
                          <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--on-surface)' }}>
                            {p.student?.name ?? 'Unknown'}
                          </p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>
                            {p.student?.email ?? p.student?.studentId}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: 700 }}>{p.room ? `Room ${p.room.roomNumber}` : '—'}</td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{p.month ?? '—'}</td>
                    <td style={{ fontWeight: 800 }}>{formatCurrency(p.amount)}</td>
                    <td>
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '0.15rem 0.5rem',
                        borderRadius: '9999px',
                        background: p.paymentMethod === 'UPI' ? '#dbeafe' : '#fef3c7',
                        color: p.paymentMethod === 'UPI' ? '#0060ad' : '#b45309'
                      }}>
                        {p.paymentMethod ?? 'UPI'}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                      {p.utrNumber ?? '—'}
                      {p.screenshotUrl && (
                        <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 700, marginTop: '0.15rem' }}>
                          📸 Proof Attached
                        </span>
                      )}
                    </td>
                    <td>{formatDate(p.createdAt)}</td>
                    <td>
                      <Badge variant={getBadgeVariant(p.status)}>
                        {getStatusText(p.status)}
                      </Badge>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          onClick={() => {
                            setSelectedPayment(p);
                            setAdminNote(p.adminNote || '');
                          }}
                          style={{
                            padding: '0.35rem 0.75rem',
                            background: 'white',
                            border: '1px solid var(--outline-variant)',
                            borderRadius: '6px',
                            color: 'var(--primary)',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                            transition: 'all 200ms'
                          }}
                        >
                          <Eye size={12} /> {p.status === 'pending' ? 'Review Proof' : 'View Details'}
                        </button>
                        {(p.status === 'approved' || p.status === 'paid') && (
                          <button
                            onClick={() => handlePrintReceipt(p)}
                            style={{
                              padding: '0.35rem 0.75rem',
                              background: '#f0fdf4',
                              border: '1px solid #bbf7d0',
                              borderRadius: '6px',
                              color: '#166534',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                              transition: 'all 200ms'
                            }}
                          >
                            <FileText size={12} /> Receipt
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Review screenshot and status update Modal */}
      {selectedPayment && (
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
            maxWidth: '850px',
            maxHeight: '90vh',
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
                  Verify Student Rent Transaction Proof
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>
                  Submitted by {selectedPayment.student?.name} for {selectedPayment.month}
                </p>
              </div>
              <button 
                onClick={() => setSelectedPayment(null)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.5rem', color: 'var(--outline)' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body (split layout: details left, screenshot right) */}
            <div 
              className={`p-6 overflow-y-auto flex-1 grid gap-6 ${selectedPayment.screenshotUrl ? 'grid-cols-1 md:grid-cols-[1fr_1.1fr]' : 'grid-cols-1'}`}
            >
              
              {/* Left Column: TXN Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ background: 'var(--surface-low)', borderRadius: 'var(--radius-md)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>Student Name</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--on-surface)' }}>{selectedPayment.student?.name}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>Room Assigned</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {selectedPayment.room ? `Room ${selectedPayment.room.roomNumber}` : 'No Room Assigned'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>Rent Amount</span>
                    <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--on-surface)' }}>
                      {formatCurrency(selectedPayment.amount)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>Payment Method</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--on-surface)' }}>{selectedPayment.paymentMethod}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>UTR Number</span>
                    <code style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--primary)' }}>{selectedPayment.utrNumber}</code>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>Submitted Date</span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--on-surface)' }}>{formatDate(selectedPayment.createdAt)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>Current Status</span>
                    <Badge variant={getBadgeVariant(selectedPayment.status)}>{selectedPayment.status}</Badge>
                  </div>
                </div>

                {/* Add/Edit admin response notes */}
                <div>
                  <label className="form-label">Admin Response Notes</label>
                  <textarea
                    placeholder="e.g. Receipt verified, rent added to database / UTR mismatch, please reupload..."
                    className="form-input"
                    style={{ minHeight: '80px', resize: 'vertical' }}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                  />
                </div>
              </div>

              {/* Right Column: Screenshot Viewer */}
              {selectedPayment.screenshotUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>Screenshot Receipt Proof</label>
                    <a 
                      href={selectedPayment.screenshotUrl} 
                      target="_blank" 
                      rel="noreferrer" 
                      style={{ fontSize: '0.75rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.2rem', fontWeight: 700 }}
                    >
                      Open Full Image <ExternalLink size={12} />
                    </a>
                  </div>
                  
                  <div style={{
                    border: '1px solid var(--surface-container)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    background: '#f1f5f9',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    height: '280px',
                    position: 'relative',
                  }}>
                    <img 
                      src={selectedPayment.screenshotUrl} 
                      alt="Payment transaction receipt proof screenshot"
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    />
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', border: '2px dashed var(--outline-variant)', borderRadius: 'var(--radius-md)', padding: '2rem', height: '280px', background: 'var(--surface-low)' }}>
                  <FileText size={40} style={{ color: 'var(--outline)', marginBottom: '0.5rem' }} />
                  <p style={{ fontWeight: 700, color: 'var(--on-surface-variant)' }}>No Proof Image Uploaded</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--outline)' }}>Student paid via Cash or omitted attachment.</p>
                </div>
              )}
            </div>

            {/* Modal Footer (Action buttons) */}
            <div style={{ 
              padding: '1.25rem 1.5rem', 
              borderTop: '1px solid var(--surface-low)', 
              display: 'flex', 
              justifyContent: 'flex-end', 
              gap: '0.75rem',
              background: 'var(--surface-low)'
            }}>
              <button
                onClick={() => setSelectedPayment(null)}
                className="btn btn-secondary"
                disabled={isProcessing}
                style={{ padding: '0.625rem 1.25rem' }}
              >
                Cancel
              </button>
              
              {selectedPayment.status === 'pending' && (
                <>
                  <button
                    onClick={() => handleUpdateStatus('rejected')}
                    disabled={isProcessing}
                    style={{
                      padding: '0.625rem 1.25rem',
                      background: '#fee2e2',
                      color: '#a83836',
                      border: '1px solid rgba(168,56,54,0.2)',
                      borderRadius: 'var(--radius-md)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      transition: 'all 200ms',
                    }}
                  >
                    <XCircle size={16} /> Reject Payment
                  </button>

                  <button
                    onClick={() => handleUpdateStatus('approved')}
                    disabled={isProcessing}
                    style={{
                      padding: '0.625rem 1.25rem',
                      background: 'linear-gradient(135deg, #1a7f4e, #2ecc71)',
                      color: 'white',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      boxShadow: '0 4px 12px rgba(26,127,78,0.2)',
                      transition: 'all 200ms',
                    }}
                  >
                    <CheckCircle2 size={16} /> Approve & Log Receipt
                  </button>
                </>
              )}

              {selectedPayment.status !== 'pending' && (
                <>
                  {(selectedPayment.status === 'approved' || selectedPayment.status === 'paid') && (
                    <button
                      onClick={() => handlePrintReceipt(selectedPayment)}
                      style={{
                        padding: '0.625rem 1.25rem',
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        color: '#166534',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem'
                      }}
                    >
                      <FileText size={16} /> Print Receipt
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      setIsProcessing(true);
                      try {
                        const response = await fetch(`/api/admin/payments/${selectedPayment.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ adminNote })
                        });
                        if (!response.ok) throw new Error('Update failed');
                        const data = await response.json();
                        setPayments((prev) => prev.map((p) => (p.id === selectedPayment.id ? { ...p, ...data.payment } : p)));
                        toast.success('Admin notes updated successfully!');
                        setSelectedPayment(null);
                      } catch (err) {
                        console.error(err);
                        toast.error('Failed to update notes.');
                      } finally {
                        setIsProcessing(false);
                      }
                    }}
                    disabled={isProcessing}
                    style={{
                      padding: '0.625rem 1.25rem',
                      background: 'var(--primary)',
                      color: 'white',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    Save Note
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
