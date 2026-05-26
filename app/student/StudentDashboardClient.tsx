'use client';

import React, { useState, useRef } from 'react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StatsCard } from '@/components/ui/StatsCard';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency, formatDate } from '@/lib/utils';
import { 
  Home, CreditCard, MessageSquare, Utensils, AlertCircle, CheckCircle, 
  Clock, Camera, Printer, Calendar, Info, Loader2, Sparkles 
} from 'lucide-react';
import { StudentAnnouncements } from '@/components/student/StudentAnnouncements';

interface Room {
  id: string;
  roomNumber: string;
  floor: number;
  type: string;
  ac: boolean;
  rentAmount: number;
  status: string;
}

interface Payment {
  id: string;
  amount: number;
  month: string;
  type: string;
  utrNumber: string | null;
  status: string;
  receiptNumber: string | null;
  adminNote: string | null;
  createdAt: string;
  dueDate: string | null;
}

interface Complaint {
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
}

interface Student {
  id: string;
  studentId: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  joinedAt: string;
  roomId: string | null;
  room: Room | null;
  payments: Payment[];
  complaints: Complaint[];
  bed?: string | null;
  securityDepositAmount?: number | null;
  refundableAmount?: number | null;
  depositDeductions?: number | null;
  depositStatus?: string | null;
  refundStatus?: string | null;
  parentName?: string | null;
  parentPhone?: string | null;
  checkOutDate?: string | null;
  visitors?: any[];
  roomTransfers?: any[];
  messFeedback?: any[];
}

interface MessSchedule {
  id: string;
  day: string;
  breakfast: string | null;
  lunch: string | null;
  dinner: string | null;
}

interface StudentDashboardClientProps {
  initialStudent: Student;
  todayMess: MessSchedule | null;
  today: string;
}

export default function StudentDashboardClient({
  initialStudent,
  todayMess,
  today
}: StudentDashboardClientProps) {
  const [student, setStudent] = useState<Student>(initialStudent);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Visitor Request Form State
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorRelation, setVisitorRelation] = useState('');
  const [visitorEntryTime, setVisitorEntryTime] = useState('');
  const [visitorExitTime, setVisitorExitTime] = useState('');
  const [submittingVisitor, setSubmittingVisitor] = useState(false);

  // Mess Feedback Form State
  const [feedbackMealType, setFeedbackMealType] = useState('breakfast');
  const [feedbackRating, setFeedbackRating] = useState('5');
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const handleVisitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName || !visitorPhone || !visitorRelation || !visitorEntryTime || !visitorExitTime) {
      triggerToast('Please fill out all visitor fields', 'error');
      return;
    }
    setSubmittingVisitor(true);
    try {
      const res = await fetch('/api/student/visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorName,
          phone: visitorPhone,
          relation: visitorRelation,
          entryTime: visitorEntryTime,
          exitTime: visitorExitTime
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit visitor request');
      
      triggerToast('Visitor request submitted successfully!');
      setVisitorName('');
      setVisitorPhone('');
      setVisitorRelation('');
      setVisitorEntryTime('');
      setVisitorExitTime('');
      
      setStudent(prev => ({
        ...prev,
        visitors: [data.visitor, ...(prev.visitors || [])]
      }));
    } catch (err: any) {
      triggerToast(err.message || 'Error submitting request', 'error');
    } finally {
      setSubmittingVisitor(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    try {
      const res = await fetch('/api/student/mess-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mealType: feedbackMealType,
          rating: Number(feedbackRating),
          feedbackText
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit feedback');
      
      triggerToast('Mess feedback submitted successfully!');
      setFeedbackText('');
      
      setStudent(prev => ({
        ...prev,
        messFeedback: [data.feedback, ...(prev.messFeedback || [])]
      }));
    } catch (err: any) {
      triggerToast(err.message || 'Error submitting feedback', 'error');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const triggerToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Stay Duration Calculation helper
  const joinedDate = new Date(student.joinedAt);
  const endDate = new Date();
  const diffTime = Math.abs(endDate.getTime() - joinedDate.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  let stayDurationText = `${diffDays} days`;
  if (diffDays >= 30) {
    const months = Math.floor(diffDays / 30);
    const remDays = diffDays % 30;
    stayDurationText = `${months} month${months > 1 ? 's' : ''}${remDays > 0 ? ` ${remDays} day${remDays > 1 ? 's' : ''}` : ''}`;
  }

  const pendingPayments = student.payments.filter(p => p.status === 'pending');
  const overduePayments = student.payments.filter(p => p.status === 'overdue');
  const rejectedPayments = student.payments.filter(p => p.status === 'rejected');
  
  const totalDuesAmount = student.payments
    .filter(p => p.status === 'pending' || p.status === 'overdue' || p.status === 'rejected')
    .reduce((acc, p) => acc + p.amount, 0);

  const openComplaints = student.complaints.filter(c => c.status === 'open' || c.status === 'in_progress');

  // Rent calculations
  const currentMonthName = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
  const currentMonthRentPayment = student.payments.find(
    p => p.month?.toLowerCase() === currentMonthName.toLowerCase() && p.type === 'rent'
  );

  let currentRentAmount = student.room?.rentAmount || 0;
  let rentDueAmount = currentRentAmount;
  let rentDueDate = new Date(new Date().getFullYear(), new Date().getMonth(), 5).toISOString(); // 5th of current month
  let rentStatus = 'unpaid';

  if (currentMonthRentPayment) {
    currentRentAmount = currentMonthRentPayment.amount;
    rentDueAmount = currentMonthRentPayment.status === 'approved' ? 0 : currentMonthRentPayment.amount;
    if (currentMonthRentPayment.dueDate) {
      rentDueDate = currentMonthRentPayment.dueDate;
    }
    rentStatus = currentMonthRentPayment.status;
  }

  // Get status badge colors
  const getRentStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'approved' || s === 'paid') {
      return { text: 'Paid', color: '#1a7f4e', bg: '#d1fae5' };
    }
    if (s === 'pending') {
      return { text: 'Pending Approval', color: '#b45309', bg: '#fef3c7' };
    }
    if (s === 'overdue' || s === 'rejected') {
      return { text: 'Overdue / Rejected', color: '#dc2626', bg: '#fee2e2' };
    }
    return { text: 'Unpaid', color: '#b45309', bg: '#fef3c7' }; // default pending/unpaid
  };

  const rentBadge = getRentStatusBadge(rentStatus);

  // Latest payment status
  const latestPayment = student.payments?.[0];

  const getBadgeVariant = (status: string) => {
    if (status === 'paid' || status === 'approved') return 'approved';
    if (status === 'overdue' || status === 'rejected') return 'rejected';
    return 'pending';
  };

  const getStatusText = (status: string) => {
    if (status === 'approved') return '✔ Approved';
    if (status === 'rejected') return '✖ Rejected';
    return status;
  };

  // Image Upload Trigger Handler
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      triggerToast('Please upload a valid image file', 'error');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      triggerToast('File size must be less than 4MB', 'error');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      // 1. Upload to local uploads dir
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error || 'Upload failed');

      // 2. Save avatarUrl to profile
      const profileRes = await fetch('/api/student/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: uploadData.url })
      });

      const profileData = await profileRes.json();
      if (!profileRes.ok) throw new Error(profileData.error || 'Failed to update profile');

      setStudent(prev => ({
        ...prev,
        avatarUrl: uploadData.url
      }));
      
      triggerToast('Profile photo updated successfully!');
    } catch (err: any) {
      console.error(err);
      triggerToast(err.message || 'Failed to update profile photo', 'error');
    } finally {
      setUploading(false);
    }
  };

  // Receipt PDF Printer
  const handlePrintReceipt = (payment: Payment) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      triggerToast('Popup blocker prevented receipt opening', 'error');
      return;
    }
    printWindow.document.write(`
      <html>
        <head>
          <title>PGable Receipt - ${payment.receiptNumber || 'N/A'}</title>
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
                <span>Receipt No: ${payment.receiptNumber || 'N/A'}</span>
                <span>Date: ${new Date(payment.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
            <div class="row">
              <div class="label">Resident Name</div>
              <div class="value">${student.name}</div>
            </div>
            <div class="row">
              <div class="label">Resident Student ID</div>
              <div class="value">${student.studentId}</div>
            </div>
            <div class="row">
              <div class="label">Assigned Room</div>
              <div class="value">Room ${student.room?.roomNumber || 'No Room Assigned'}</div>
            </div>
            <div class="row">
              <div class="label">Bill Category</div>
              <div class="value">${payment.type}</div>
            </div>
            <div class="row">
              <div class="label">Month Coverage</div>
              <div class="value">${payment.month}</div>
            </div>
            <div class="row">
              <div class="label">Transaction Reference UTR</div>
              <div class="value">${payment.utrNumber || 'N/A'}</div>
            </div>
            <div class="row total">
              <div class="label">Amount Settled</div>
              <div class="value">₹${payment.amount.toLocaleString('en-IN')}</div>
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
    triggerToast('Generated print receipt successfully!');
  };

  return (
    <div className="p-4 md:p-8 max-w-[1200px] w-full mx-auto relative">
      {/* Toast notifications */}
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
          border: '1px solid rgba(255,255,255,0.1)',
          animation: 'slideIn 300ms ease-out'
        }}>
          {toast.text}
        </div>
      )}

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: 'none' }}
        accept="image/*"
      />

      {/* Welcome and Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {/* Avatar widget */}
        <div 
          onClick={handleAvatarClick}
          style={{ 
            position: 'relative', 
            cursor: 'pointer',
            borderRadius: '50%',
            transition: 'transform 200ms ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.04)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <Avatar name={student.name} imageUrl={student.avatarUrl} size="xl" />
          
          <div style={{
            position: 'absolute',
            bottom: '2px',
            right: '2px',
            background: 'var(--primary)',
            color: 'white',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-md)',
            border: '2px solid white'
          }}>
            {uploading ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
          </div>
        </div>

        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            Welcome back, {student.name.split(' ')[0]} 👋 <Sparkles size={20} style={{ color: 'var(--primary)' }} />
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.35rem', fontSize: '0.9rem' }}>
            Dossier ID: {student.studentId} · Stay Duration: <strong style={{ color: 'var(--primary)' }}>{stayDurationText}</strong>
          </p>
        </div>
      </div>

      {/* Latest Payment Status Banner */}
      {latestPayment && latestPayment.status === 'approved' && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          background: 'linear-gradient(135deg, #d1fae5, #ecfdf5)',
          border: '1px solid #1a7f4e',
          borderRadius: 'var(--radius-lg)',
          padding: '1rem 1.5rem',
          marginBottom: '1.5rem',
          boxShadow: '0 4px 12px rgba(26,127,78,0.06)',
          animation: 'fadeIn 300ms ease'
        }}>
          <CheckCircle size={20} style={{ color: '#1a7f4e', flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <p style={{ fontWeight: 800, color: '#1a7f4e', fontSize: '0.9rem' }}>Rent Payment Approved!</p>
              <p style={{ color: '#1e5e3a', fontSize: '0.85rem', marginTop: '0.15rem' }}>
                Your rent payment of <strong>{formatCurrency(latestPayment.amount)}</strong> for <strong>{latestPayment.month}</strong> has been verified. 
                Receipt: <code style={{ fontWeight: 700 }}>{latestPayment.receiptNumber}</code>
                {latestPayment.adminNote && <span> (Note: "{latestPayment.adminNote}")</span>}
              </p>
            </div>
            <button
              onClick={() => handlePrintReceipt(latestPayment)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                padding: '0.4rem 0.8rem',
                background: '#1a7f4e',
                color: 'white',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <Printer size={13} /> Print Receipt
            </button>
          </div>
        </div>
      )}

      {latestPayment && latestPayment.status === 'rejected' && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          background: 'linear-gradient(135deg, #fee2e2, #fef2f2)',
          border: '1px solid #dc2626',
          borderRadius: 'var(--radius-lg)',
          padding: '1rem 1.5rem',
          marginBottom: '1.5rem',
          boxShadow: '0 4px 12px rgba(220,38,38,0.06)',
          animation: 'fadeIn 300ms ease'
        }}>
          <AlertCircle size={20} style={{ color: '#dc2626', flexShrink: 0 }} />
          <div>
            <p style={{ fontWeight: 800, color: '#dc2626', fontSize: '0.9rem' }}>Rent Receipt Rejected</p>
            <p style={{ color: '#7f1d1d', fontSize: '0.85rem', marginTop: '0.15rem' }}>
              Your payment verification of <strong>{formatCurrency(latestPayment.amount)}</strong> was rejected by admin.
              {latestPayment.adminNote && <span> Reason: "<strong>{latestPayment.adminNote}</strong>"</span>}
            </p>
          </div>
        </div>
      )}

      {latestPayment && latestPayment.status === 'pending' && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          background: 'linear-gradient(135deg, #fffbeb, #fef3c7)',
          border: '1px solid #d97706',
          borderRadius: 'var(--radius-lg)',
          padding: '1rem 1.5rem',
          marginBottom: '1.5rem',
          boxShadow: '0 4px 12px rgba(217,119,6,0.06)',
          animation: 'fadeIn 300ms ease'
        }}>
          <Clock size={20} style={{ color: '#d97706', flexShrink: 0 }} />
          <div>
            <p style={{ fontWeight: 800, color: '#d97706', fontSize: '0.9rem' }}>Verification Pending</p>
            <p style={{ color: '#78350f', fontSize: '0.85rem', marginTop: '0.15rem' }}>
              Your receipt of <strong>{formatCurrency(latestPayment.amount)}</strong> is being evaluated. Dues will update once approved.
            </p>
          </div>
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        <StatsCard
          title="Stay Tenure"
          value={stayDurationText}
          icon={<Calendar size={22} />}
          color="var(--primary)"
          bgColor="rgba(0,96,173,0.06)"
          change={`Checked in: ${formatDate(student.joinedAt)}`}
          changeType="neutral"
        />
        <StatsCard
          title="Pending Dues"
          value={totalDuesAmount > 0 ? formatCurrency(totalDuesAmount) : '₹0.00'}
          icon={<CreditCard size={22} />}
          color={overduePayments.length > 0 || rejectedPayments.length > 0 ? '#a83836' : '#b45309'}
          bgColor={overduePayments.length > 0 || rejectedPayments.length > 0 ? '#fee2e2' : '#fef3c7'}
          change={overduePayments.length > 0 || rejectedPayments.length > 0 ? 'Action required!' : 'Up to date'}
          changeType={overduePayments.length > 0 || rejectedPayments.length > 0 ? 'down' : 'neutral'}
        />
        <StatsCard
          title="My Complaints"
          value={openComplaints.length}
          icon={<MessageSquare size={22} />}
          color="#635983"
          bgColor="#ede9fe"
          change="Open complaints"
          changeType="neutral"
        />
      </div>

      {/* Grid container */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Live Broadcast announcements */}
        <StudentAnnouncements />

        {/* Room Info */}
        <Card>
          <CardHeader><CardTitle>My Room Details</CardTitle></CardHeader>
          {student.room ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ padding: '1.25rem', background: 'linear-gradient(135deg, #dbeafe, #eff6ff)', borderRadius: '1rem' }}>
                <p style={{ fontSize: '2rem', fontWeight: 800, color: '#0060ad', margin: 0 }}>Room {student.room.roomNumber}</p>
                <p style={{ color: '#0060ad', fontSize: '1.1rem', fontWeight: 700, marginTop: '0.25rem', marginBottom: 0 }}>Bed {student.bed || 'Not Assigned'}</p>
                <p style={{ color: '#596064', fontSize: '0.85rem', marginTop: '0.5rem', marginBottom: 0 }}>Floor {student.room.floor} · {student.room.type} sharing · {student.room.ac ? 'AC' : 'Non-AC'}</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--surface-low)' }}>
                  <span style={{ color: 'var(--on-surface-variant)' }}>Monthly Rent</span>
                  <span style={{ fontWeight: 800, color: 'var(--primary)' }}>{formatCurrency(student.room.rentAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--surface-low)' }}>
                  <span style={{ color: 'var(--on-surface-variant)' }}>Check-in Date</span>
                  <span style={{ fontWeight: 600 }}>{formatDate(student.joinedAt)}</span>
                </div>
                {student.checkOutDate && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--surface-low)' }}>
                    <span style={{ color: 'var(--on-surface-variant)' }}>Check-out Date</span>
                    <span style={{ fontWeight: 600, color: '#dc2626' }}>{formatDate(student.checkOutDate)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
                  <span style={{ color: 'var(--on-surface-variant)' }}>Room Status</span>
                  <Badge variant={student.room.status as any}>{student.room.status}</Badge>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
              <Home size={40} style={{ color: 'var(--outline-variant)', margin: '0 auto 0.75rem' }} />
              <p style={{ fontWeight: 600, color: 'var(--on-surface)', marginBottom: '0.25rem' }}>No room assigned</p>
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem' }}>Contact your admin to get a room assigned.</p>
            </div>
          )}
        </Card>

        {/* Monthly Rent Due Status */}
        <Card>
          <CardHeader><CardTitle>Monthly Rent & Payment Status</CardTitle></CardHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div style={{ padding: '1rem', background: 'var(--surface-low)', borderRadius: '0.75rem', border: '1px solid var(--surface-container)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--on-surface)' }}>Current Month</span>
                <span style={{ fontWeight: 800, color: 'var(--primary)' }}>{currentMonthName}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--surface-low)' }}>
                <span style={{ color: 'var(--on-surface-variant)' }}>Monthly Rent Amount</span>
                <span style={{ fontWeight: 700 }}>{formatCurrency(currentRentAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--surface-low)' }}>
                <span style={{ color: 'var(--on-surface-variant)' }}>Rent Due Amount</span>
                <span style={{ fontWeight: 800, color: rentDueAmount > 0 ? '#dc2626' : '#166534' }}>{formatCurrency(rentDueAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--surface-low)' }}>
                <span style={{ color: 'var(--on-surface-variant)' }}>Rent Due Date</span>
                <span style={{ fontWeight: 600 }}>{formatDate(rentDueDate)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', alignItems: 'center' }}>
                <span style={{ color: 'var(--on-surface-variant)' }}>Payment Status</span>
                <span style={{
                  padding: '0.25rem 0.6rem',
                  borderRadius: '0.375rem',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  backgroundColor: rentBadge.bg,
                  color: rentBadge.color
                }}>
                  {rentBadge.text}
                </span>
              </div>
            </div>

            {rentDueAmount > 0 && (
              <a
                href="/student/payments"
                style={{
                  display: 'block',
                  textAlign: 'center',
                  padding: '0.6rem',
                  background: 'var(--primary)',
                  color: 'white',
                  borderRadius: '0.5rem',
                  textDecoration: 'none',
                  fontWeight: 700,
                  marginTop: '0.5rem',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                Pay Now
              </a>
            )}
          </div>
        </Card>

        {/* Today's Mess */}
        <Card>
          <CardHeader>
            <CardTitle>Today's Mess Menu</CardTitle>
            <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, textTransform: 'capitalize' }}>{today}</span>
          </CardHeader>
          {!todayMess || (!todayMess.breakfast && !todayMess.lunch && !todayMess.dinner) ? (
            <div style={{ textAlign: 'center', padding: '1.5rem' }}>
              <Utensils size={36} style={{ color: 'var(--outline-variant)', margin: '0 auto 0.5rem' }} />
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>Menu not set for today</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {todayMess.breakfast && (
                <div style={{ padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem' }}>
                  <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                    Breakfast · 8:00 AM - 9:30 AM
                  </p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--on-surface)', fontWeight: 500 }}>{todayMess.breakfast}</p>
                </div>
              )}
              {todayMess.lunch && (
                <div style={{ padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem' }}>
                  <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                    Lunch · 12:30 PM - 2:00 PM
                  </p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--on-surface)', fontWeight: 500 }}>{todayMess.lunch}</p>
                </div>
              )}
              {todayMess.dinner && (
                <div style={{ padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem' }}>
                  <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                    Dinner · 8:00 PM - 9:30 PM
                  </p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--on-surface)', fontWeight: 500 }}>{todayMess.dinner}</p>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Recent Payments & Receipt Prints */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Billing & Receipts</CardTitle>
            <a href="/student/payments" style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>View all →</a>
          </CardHeader>
          {student.payments.length === 0 ? (
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No payments yet</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {student.payments.map((p) => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <p style={{ fontWeight: 600, fontSize: '0.875rem', textTransform: 'capitalize' }}>{p.type}</p>
                      {p.status === 'approved' && (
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
                          <Printer size={12} />
                        </button>
                      )}
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Due: {p.dueDate ? formatDate(p.dueDate) : formatDate(p.createdAt)}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontWeight: 700 }}>{formatCurrency(p.amount)}</p>
                    <Badge variant={getBadgeVariant(p.status)}>{getStatusText(p.status)}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Complaints */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Complaints History</CardTitle>
            <a href="/student/complaints" style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>View all →</a>
          </CardHeader>
          {student.complaints.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem' }}>
              <CheckCircle size={36} style={{ color: '#1a7f4e', margin: '0 auto 0.5rem' }} />
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No complaints filed</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {student.complaints.map((c) => (
                <div key={c.id} style={{ padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{c.title}</p>
                    <Badge variant={c.status as any}>{c.status.replace('_', ' ')}</Badge>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', textTransform: 'capitalize' }}>{c.category} · {c.priority} priority</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Security Deposit & Emergency Contacts */}
        <Card>
          <CardHeader><CardTitle>Security Deposit & Emergency Contacts</CardTitle></CardHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div style={{ padding: '1rem', background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', borderRadius: '0.75rem', border: '1px solid #bbf7d0' }}>
              <p style={{ fontWeight: 800, color: '#166534', margin: 0, fontSize: '0.95rem' }}>Security Deposit Status</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
                <div>
                  <span style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem' }}>Deposit Amount</span>
                  <p style={{ fontWeight: 800, margin: 0 }}>{student.securityDepositAmount ? formatCurrency(student.securityDepositAmount) : '₹0.00'}</p>
                </div>
                <div>
                  <span style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem' }}>Refundable Balance</span>
                  <p style={{ fontWeight: 800, color: 'var(--primary)', margin: 0 }}>{student.refundableAmount ? formatCurrency(student.refundableAmount) : '₹0.00'}</p>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem', borderTop: '1px solid #bbf7d0', paddingTop: '0.5rem' }}>
                <div>
                  <span style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem' }}>Deductions</span>
                  <p style={{ fontWeight: 700, color: '#991b1b', margin: 0 }}>{student.depositDeductions ? formatCurrency(student.depositDeductions) : '₹0.00'}</p>
                </div>
                <div>
                  <span style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem' }}>Deposit Status</span>
                  <div style={{ marginTop: '0.2rem' }}>
                    <Badge variant={student.depositStatus === 'paid' ? 'paid' : 'pending' as any}>
                      {student.depositStatus || 'unpaid'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '1rem', background: 'var(--surface-low)', borderRadius: '0.75rem', border: '1px solid var(--surface-container)' }}>
              <p style={{ fontWeight: 800, color: 'var(--on-surface)', margin: 0, fontSize: '0.9rem' }}>Emergency Parent/Guardian</p>
              <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <p style={{ margin: 0 }}><strong>Name:</strong> {student.parentName || 'Not Registered'}</p>
                <p style={{ margin: 0 }}><strong>Phone:</strong> {student.parentPhone || 'Not Registered'}</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Room Transfer History */}
        <Card>
          <CardHeader><CardTitle>Room & Bed Transfer Log</CardTitle></CardHeader>
          {!student.roomTransfers || student.roomTransfers.length === 0 ? (
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem' }}>No room/bed transfers logged yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
              {student.roomTransfers.map((rt) => (
                <div key={rt.id} style={{ padding: '0.75rem', background: 'var(--surface-low)', borderRadius: '0.75rem', border: '1px solid var(--surface-container)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'var(--on-surface)' }}>
                    <span>
                      {rt.fromRoom ? `Room ${rt.fromRoom.roomNumber}` : 'Unassigned'} ({rt.fromBed ? `Bed ${rt.fromBed}` : '-'})
                      {' ➔ '}
                      {rt.toRoom ? `Room ${rt.toRoom.roomNumber}` : 'Unassigned'} ({rt.toBed ? `Bed ${rt.toBed}` : '-'})
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>{formatDate(rt.transferDate)}</span>
                  </div>
                  {rt.reason && (
                    <p style={{ margin: '0.25rem 0 0', color: 'var(--on-surface-variant)', fontSize: '0.75rem' }}>
                      Reason: "{rt.reason}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Visitor Entry Request */}
        <Card>
          <CardHeader><CardTitle>Visitor Entry Request</CardTitle></CardHeader>
          <form onSubmit={handleVisitorSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>Visitor Name</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--outline-variant)', fontSize: '0.85rem' }}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>Visitor Phone</label>
                <input
                  type="tel"
                  placeholder="9876543210"
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--outline-variant)', fontSize: '0.85rem' }}
                  required
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>Relation</label>
                <input
                  type="text"
                  placeholder="Parent, Friend, etc."
                  value={visitorRelation}
                  onChange={(e) => setVisitorRelation(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--outline-variant)', fontSize: '0.85rem' }}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>Entry Date/Time</label>
                <input
                  type="datetime-local"
                  value={visitorEntryTime}
                  onChange={(e) => setVisitorEntryTime(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--outline-variant)', fontSize: '0.85rem' }}
                  required
                />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>Expected Exit Date/Time</label>
              <input
                type="datetime-local"
                value={visitorExitTime}
                onChange={(e) => setVisitorExitTime(e.target.value)}
                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--outline-variant)', fontSize: '0.85rem' }}
                required
              />
            </div>
            <button type="submit" disabled={submittingVisitor} style={{ padding: '0.6rem', fontSize: '0.85rem', fontWeight: 700, width: '100%', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', transition: 'background 0.2s' }}>
              {submittingVisitor ? 'Submitting...' : 'Request Entry Approval'}
            </button>
          </form>

          {/* Historical Visitors List */}
          {student.visitors && student.visitors.length > 0 && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--surface-low)', paddingTop: '1rem' }}>
              <p style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>Previous Requests</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '160px', overflowY: 'auto' }}>
                {student.visitors.map((v) => (
                  <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', background: 'var(--surface-low)', borderRadius: '0.5rem', fontSize: '0.75rem' }}>
                    <div>
                      <p style={{ fontWeight: 600, margin: 0 }}>{v.visitorName} ({v.relation})</p>
                      <p style={{ margin: 0, color: 'var(--on-surface-variant)' }}>In: {formatDate(v.entryTime)}</p>
                    </div>
                    <Badge variant={v.status === 'approved' ? 'paid' : v.status === 'rejected' ? 'overdue' : 'pending' as any}>{v.status}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Mess Feedback System */}
        <Card>
          <CardHeader><CardTitle>Meal & Mess Feedback</CardTitle></CardHeader>
          <form onSubmit={handleFeedbackSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>Select Meal</label>
                <select
                  value={feedbackMealType}
                  onChange={(e) => setFeedbackMealType(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--outline-variant)', fontSize: '0.85rem', background: 'white' }}
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>Rating</label>
                <select
                  value={feedbackRating}
                  onChange={(e) => setFeedbackRating(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--outline-variant)', fontSize: '0.85rem', background: 'white' }}
                >
                  <option value="5">⭐⭐⭐⭐⭐ Excellent</option>
                  <option value="4">⭐⭐⭐⭐ Good</option>
                  <option value="3">⭐⭐⭐ Average</option>
                  <option value="2">⭐⭐ Fair</option>
                  <option value="1">⭐ Poor</option>
                </select>
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>Comments / Suggestions</label>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="What did you like or how can we improve?"
                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--outline-variant)', fontSize: '0.85rem', minHeight: '60px', resize: 'vertical' }}
              />
            </div>
            <button type="submit" disabled={submittingFeedback} style={{ padding: '0.6rem', fontSize: '0.85rem', fontWeight: 700, width: '100%', background: '#635983', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', transition: 'background 0.2s' }}>
              {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>

          {/* Historical Feedback List */}
          {student.messFeedback && student.messFeedback.length > 0 && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--surface-low)', paddingTop: '1rem' }}>
              <p style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>My Feedback History</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '160px', overflowY: 'auto' }}>
                {student.messFeedback.map((mf) => (
                  <div key={mf.id} style={{ padding: '0.5rem', background: 'var(--surface-low)', borderRadius: '0.5rem', fontSize: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                      <span style={{ textTransform: 'capitalize' }}>{mf.mealType} ({'⭐'.repeat(mf.rating)})</span>
                      <span style={{ color: 'var(--on-surface-variant)' }}>{formatDate(mf.createdAt)}</span>
                    </div>
                    {mf.feedbackText && <p style={{ margin: '0.2rem 0 0', color: 'var(--on-surface-variant)' }}>{mf.feedbackText}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

      </div>
    </div>
  );
}
