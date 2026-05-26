'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { CreditCard, CheckCircle, Clock, AlertCircle, Upload, QrCode, Copy, Check, FileText, Printer, Loader2, X } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { toast } from 'sonner';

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
  room?: {
    roomNumber: string;
  } | null;
}

interface UpiConfig {
  upiId: string;
  payeeName: string;
  instructions: string;
}

interface StudentPaymentsManagerProps {
  initialPayments: Payment[];
  upiConfig: UpiConfig;
  rentAmount: number;
}

export default function StudentPaymentsManager({
  initialPayments,
  upiConfig,
  rentAmount
}: StudentPaymentsManagerProps) {
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [amount, setAmount] = useState(rentAmount > 0 ? rentAmount.toString() : '');

  // Receipt PDF Printer
  const handlePrintReceipt = (payment: Payment) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Popup blocker prevented receipt opening');
      return;
    }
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
              <div class="label">Assigned Room</div>
              <div class="value">Room \${roomNumber}</div>
            </div>
            <div class="row">
              <div class="label">Bill Category</div>
              <div class="value">\${payment.type}</div>
            </div>
            <div class="row">
              <div class="label">Month Coverage</div>
              <div class="value">\${payment.month}</div>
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

  // Generate active months dropdown
  const generateMonths = () => {
    const list = [];
    const now = new Date();
    for (let i = -3; i <= 2; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      list.push(d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
    }
    return list;
  };
  const monthsList = generateMonths();
  const [selectedMonth, setSelectedMonth] = useState(monthsList[3]); // Current month is index 3
  
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash'>('UPI');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  // Stats calculation
  const totalPaid = payments
    .filter((p) => p.status === 'paid' || p.status === 'approved')
    .reduce((acc, p) => acc + p.amount, 0);
  const totalPending = payments
    .filter((p) => p.status === 'pending')
    .reduce((acc, p) => acc + p.amount, 0);
  const totalOverdue = payments
    .filter((p) => p.status === 'overdue' || p.status === 'rejected')
    .reduce((acc, p) => acc + p.amount, 0);

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(upiConfig.upiId);
    setCopied(true);
    toast.success('UPI ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      toast.error('Only JPG, PNG, and PDF formats are supported.');
      return;
    }

    setScreenshotFile(file);
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      setScreenshotUrl(data.url);
      toast.success('Receipt screenshot uploaded successfully!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to upload screenshot. Please try again.');
      setScreenshotFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    if (paymentMethod === 'UPI' && !utrNumber.trim()) {
      toast.error('UTR / Transaction ID is required for UPI payments');
      return;
    }
    if (paymentMethod === 'UPI') {
      const utrRegex = /^[A-Za-z0-9]{8,18}$/;
      if (!utrRegex.test(utrNumber.trim())) {
        toast.error('Please enter a valid Transaction ID / UTR Number (8 to 18 alphanumeric characters).');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/student/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(amount),
          month: selectedMonth,
          paymentMethod,
          utrNumber: paymentMethod === 'UPI' ? utrNumber.trim() : 'CASH-' + selectedMonth.replace(' ', '-').toUpperCase(),
          screenshotUrl: screenshotUrl || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to submit payment');
      }

      const data = await response.json();
      
      // Update local state list instantly
      setPayments((prev) => [data.payment, ...prev]);
      
      toast.success('Payment submitted successfully. Waiting for admin approval.');
      
      // Clear inputs
      setUtrNumber('');
      setScreenshotUrl('');
      setScreenshotFile(null);
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'Payment submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Status Badge Mapper helper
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

  // Use static local QR code consistently
  const upiQrUrl = "/uploads/my-qr.png";

  return (
    <div>
      {/* Summary Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total Paid', amount: totalPaid, color: '#1a7f4e', bg: '#d1fae5', icon: <CheckCircle size={20} /> },
          { label: 'Pending Approval', amount: totalPending, color: '#b45309', bg: '#fef3c7', icon: <Clock size={20} /> },
          { label: 'Overdue / Rejected', amount: totalOverdue, color: '#a83836', bg: '#fee2e2', icon: <AlertCircle size={20} /> },
        ].map(({ label, amount, color, bg, icon }) => (
          <div key={label} style={{ background: 'white', borderRadius: '1.25rem', padding: '1.25rem', boxShadow: 'var(--shadow-card)', border: '1px solid rgba(172,179,183,0.15)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ color, background: bg, borderRadius: '0.75rem', padding: '0.6rem', display: 'flex' }}>{icon}</div>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--on-surface)', marginTop: '0.15rem' }}>{formatCurrency(amount)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8 mb-8 items-start">
        
        {/* Payment Submission Card */}
        <Card>
          <div style={{ borderBottom: '1px solid var(--surface-low)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--on-surface)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CreditCard size={20} style={{ color: 'var(--primary)' }} /> Record a New Rent Payment
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>Fill in details after making the rent transaction.</p>
          </div>

          <form onSubmit={handleSubmitPayment} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Payment Amount (₹)</label>
                <input
                  type="number"
                  placeholder="Enter amount"
                  className="form-input"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
                {rentAmount > 0 && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--primary)', marginTop: '0.25rem', fontWeight: 600 }}>
                    Your room monthly rent: {formatCurrency(rentAmount)}
                  </p>
                )}
              </div>

              <div>
                <label className="form-label">Month & Year</label>
                <select
                  className="form-input"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  required
                >
                  {monthsList.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="form-label">Payment Method</label>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {['UPI', 'Cash'].map((method) => (
                  <button
                    type="button"
                    key={method}
                    onClick={() => setPaymentMethod(method as any)}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      fontWeight: 700,
                      border: paymentMethod === method 
                        ? '2px solid var(--primary)' 
                        : '2px solid var(--surface-low)',
                      background: paymentMethod === method 
                        ? 'rgba(0, 96, 173, 0.04)' 
                        : 'white',
                      color: paymentMethod === method ? 'var(--primary)' : 'var(--on-surface-variant)',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      transition: 'all 200ms ease',
                    }}
                  >
                    {method === 'UPI' ? '📱 UPI Mobile Pay' : '💵 Cash / Handover'}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'UPI' && (
              <div>
                <label className="form-label">UTR / Transaction ID</label>
                <input
                  type="text"
                  placeholder="Enter 12-digit UTR/TXN reference number"
                  className="form-input"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <label className="form-label">Upload Payment Screenshot / Receipt</label>
              
              {!screenshotUrl ? (
                <div 
                  style={{
                    border: '2px dashed var(--outline-variant)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.5rem',
                    textAlign: 'center',
                    background: 'var(--surface-low)',
                    position: 'relative',
                    cursor: 'pointer',
                    transition: 'all 200ms ease',
                  }}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,application/pdf"
                    onChange={handleScreenshotUpload}
                    style={{
                      opacity: 0,
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      cursor: 'pointer',
                    }}
                    disabled={isUploading || isSubmitting}
                  />
                  {isUploading ? (
                    <>
                      <Loader2 className="animate-spin" style={{ color: 'var(--primary)', margin: '0 auto 0.5rem', display: 'block' }} size={24} />
                      <p style={{ fontSize: '0.85rem', color: 'var(--on-surface)', fontWeight: 600 }}>
                        Uploading screenshot...
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload size={24} style={{ color: 'var(--outline)', margin: '0 auto 0.5rem' }} />
                      <p style={{ fontSize: '0.85rem', color: 'var(--on-surface)', fontWeight: 600 }}>
                        Click to browse or drag payment screenshot
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>
                        Supports PNG, JPG or PDF up to 5MB
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div style={{
                  background: '#f0fdf4',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 1rem',
                  border: '1px solid rgba(22, 163, 74, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}>
                  {screenshotFile?.type === 'application/pdf' ? (
                    <FileText size={28} style={{ color: '#ef4444' }} />
                  ) : (
                    <img 
                      src={screenshotUrl} 
                      alt="Uploaded Receipt Thumbnail" 
                      style={{ width: '40px', height: '40px', borderRadius: '0.375rem', objectFit: 'cover' }}
                    />
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#166534', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {screenshotFile ? screenshotFile.name : 'Payment Screenshot Attached'}
                    </span>
                    <span style={{ fontSize: '0.65rem', color: '#22c55e' }}>
                      ✓ Uploaded successfully
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setScreenshotUrl('');
                      setScreenshotFile(null);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'rgba(0, 0, 0, 0.4)',
                      cursor: 'pointer',
                      padding: '0.25rem'
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              style={{
                width: '100%',
                padding: '0.875rem',
                background: isSubmitting || isUploading
                  ? 'var(--outline-variant)'
                  : 'linear-gradient(135deg, var(--primary), var(--primary-light))',
                color: 'white',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontWeight: 800,
                fontSize: '0.95rem',
                cursor: isSubmitting || isUploading ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 14px rgba(0, 96, 173, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                transition: 'all 200ms ease',
              }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Submitting...
                </>
              ) : (
                '✔ Submit Payment Reference'
              )}
            </button>
          </form>
        </Card>

        {/* Configurable QR Code Card */}
        {paymentMethod === 'UPI' && (
          <Card style={{ boxShadow: 'var(--shadow-card)', borderRadius: '1.5rem', overflow: 'hidden', border: '1px solid rgba(172,179,183,0.15)' }}>
            <div style={{ borderBottom: '1px solid var(--surface-low)', paddingBottom: '1rem', marginBottom: '1.25rem', textAlign: 'center' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--on-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <QrCode size={20} style={{ color: 'var(--primary)' }} /> Instant UPI QR Scanner
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>Scan this code to pay directly using any app.</p>
            </div>

            {/* Premium QR image and glowing scanner box */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem 0' }}>
              <div style={{
                position: 'relative',
                padding: '1rem',
                background: 'white',
                borderRadius: '1.25rem',
                boxShadow: '0 8px 30px rgba(0,0,0,0.06)',
                border: '1px solid var(--surface-container)',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '210px',
                height: '210px',
              }}>
                {/* Corner Borders */}
                <div style={{ position: 'absolute', top: '10px', left: '10px', width: '20px', height: '20px', borderTop: '4px solid var(--primary)', borderLeft: '4px solid var(--primary)' }} />
                <div style={{ position: 'absolute', top: '10px', right: '10px', width: '20px', height: '20px', borderTop: '4px solid var(--primary)', borderRight: '4px solid var(--primary)' }} />
                <div style={{ position: 'absolute', bottom: '10px', left: '10px', width: '20px', height: '20px', borderBottom: '4px solid var(--primary)', borderLeft: '4px solid var(--primary)' }} />
                <div style={{ position: 'absolute', bottom: '10px', right: '10px', width: '20px', height: '20px', borderBottom: '4px solid var(--primary)', borderRight: '4px solid var(--primary)' }} />
                
                {/* QR Image */}
                <img 
                  src={upiQrUrl} 
                  alt="UPI Payment QR Code" 
                  style={{ width: '170px', height: '170px', display: 'block', margin: '0 auto', objectFit: 'contain' }} 
                />
                
                {/* Animated Scanning Line */}
                <div style={{
                  position: 'absolute',
                  left: '20px',
                  right: '20px',
                  height: '2px',
                  background: 'linear-gradient(90deg, transparent, var(--primary), transparent)',
                  boxShadow: '0 0 8px var(--primary)',
                  animation: 'scan 2.5s infinite linear',
                }} />
              </div>

              {/* Instruction Text */}
              <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', fontWeight: 600, textAlign: 'center', margin: '0.25rem 0 1rem', maxWidth: '280px' }}>
                “After payment upload screenshot and enter UTR for verification.”
              </p>

              {/* Amount Label */}
              <div style={{ marginBottom: '1.25rem', textAlign: 'center' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>QR Scan Value</p>
                <p style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--primary)', marginTop: '0.1rem' }}>
                  {formatCurrency(parseFloat(amount) || 0)}
                </p>
              </div>
            </div>

            {/* Payee Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', background: 'var(--surface-low)', borderRadius: 'var(--radius-md)', padding: '0.875rem 1rem', marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>Payee Name</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--on-surface)' }}>{upiConfig.payeeName}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--surface-container)', paddingTop: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>UPI ID</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <code style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>{upiConfig.upiId}</code>
                  <button 
                    type="button"
                    onClick={handleCopyUPI} 
                    style={{
                      border: 'none', 
                      background: 'white', 
                      padding: '0.2rem 0.4rem', 
                      borderRadius: '4px', 
                      cursor: 'pointer',
                      display: 'flex',
                      color: 'var(--primary)',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                    }}
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Instructions */}
            <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
              <FileText size={16} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '0.1rem' }} />
              <p style={{ fontSize: '0.785rem', color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>
                {upiConfig.instructions}
              </p>
            </div>
          </Card>
        )}
      </div>

      {/* Payment History Card */}
      <Card padding="none">
        <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--surface-low)' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--on-surface)' }}>My Payment Submission History</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--on-surface-variant)', marginTop: '0.2rem' }}>Review verification status of rent transactions.</p>
        </div>

        {payments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <CreditCard size={48} style={{ color: 'var(--outline-variant)', margin: '0 auto 1rem' }} />
            <p style={{ fontWeight: 700, color: 'var(--on-surface)' }}>No payments found</p>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem' }}>Your transactions will appear here once submitted.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>UTR Reference</th>
                  <th>Submitted Date</th>
                  <th>Status</th>
                  <th>Admin Response</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 800, color: 'var(--primary)' }}>{p.month ?? '—'}</td>
                    <td style={{ fontWeight: 700 }}>{formatCurrency(p.amount)}</td>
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
                        <a 
                          href={p.screenshotUrl} 
                          target="_blank" 
                          rel="noreferrer" 
                          style={{
                            display: 'block', 
                            fontSize: '0.7rem', 
                            color: 'var(--primary)', 
                            fontWeight: 700,
                            textDecoration: 'underline',
                            marginTop: '0.15rem'
                          }}
                        >
                          👁 View Proof
                        </a>
                      )}
                    </td>
                    <td>{formatDate(p.createdAt)}</td>
                    <td>
                      <Badge variant={getBadgeVariant(p.status)}>
                        {getStatusText(p.status)}
                      </Badge>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: p.status === 'rejected' ? '#a83836' : 'var(--on-surface-variant)', maxWidth: '200px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
                      {p.adminNote ? p.adminNote : <span style={{ color: 'var(--outline-variant)' }}>No response notes</span>}
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>
                      {p.receiptNumber ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span>{p.receiptNumber}</span>
                          <button
                            onClick={() => handlePrintReceipt(p)}
                            title="Print Receipt"
                            style={{
                              border: 'none',
                              background: 'none',
                              cursor: 'pointer',
                              color: 'var(--primary)',
                              padding: '2px',
                              display: 'flex',
                              alignItems: 'center'
                            }}
                          >
                            <Printer size={12} style={{ color: 'var(--primary)' }} />
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--outline-variant)' }}>Pending Approval</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
