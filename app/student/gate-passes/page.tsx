'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  Sparkles, CheckCircle2, XCircle, Clock, Calendar, 
  MapPin, Send, Plus, ArrowRight, Loader2, AlertCircle, 
  ShieldAlert, FileDown, Eye, Trash2, QrCode, 
  Info, Check, HelpCircle, Activity, Archive, Hash, 
  ChevronRight, ArrowUpRight, ShieldCheck, User, CalendarClock, Key
} from 'lucide-react';
import { toast } from 'sonner';

interface StudentPass {
  id: string;
  type: string;
  reason: string;
  leaveTime: string;
  returnTime: string;
  status: string;
  adminNote: string;
  createdAt: string;
}

export default function StudentGatePassesPage() {
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [passes, setPasses] = useState<StudentPass[]>([]);
  const [studentName, setStudentName] = useState<string>('Student');
  const [studentId, setStudentId] = useState<string>('STUDENT_ID');

  // Request Form State
  const [showFormModal, setShowFormModal] = useState(false);
  const [passType, setPassType] = useState('outing');
  const [reason, setReason] = useState('');
  const [leaveTime, setLeaveTime] = useState('');
  const [returnTime, setReturnTime] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Detail Modal State
  const [selectedPass, setSelectedPass] = useState<StudentPass | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Cancel Modal State
  const [passToCancel, setPassToCancel] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    fetchStudentPasses();
  }, []);

  async function fetchStudentPasses() {
    setLoading(true);
    try {
      const res = await fetch('/api/student/gate-passes');
      if (res.status === 403) {
        setIsLocked(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.isLocked) {
          setIsLocked(true);
        } else {
          setPasses(data.passes || []);
          setStudentName(data.studentName || 'Student');
          setStudentId(data.studentId || 'PG Student');
          setError(null);
        }
      } else {
        setError('Failed to fetch gate passes history.');
      }
    } catch (err) {
      setError('Connection failed. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason || !leaveTime || !returnTime) {
      toast.error('Please fill in all details.');
      return;
    }

    const leaveDate = new Date(leaveTime);
    const returnDate = new Date(returnTime);

    if (returnDate <= leaveDate) {
      toast.error('Expected return time must be after departure time.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/student/gate-passes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: passType,
          reason,
          leaveTime,
          returnTime
        })
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(data.message || 'Gate pass request submitted successfully!');
        if (data.pass) {
          setPasses(prev => [data.pass, ...prev]);
        }
        setShowFormModal(false);
        setReason('');
        setLeaveTime('');
        setReturnTime('');
      } else {
        const errData = await res.json();
        toast.error(errData.error || 'Failed to submit request.');
      }
    } catch (err) {
      toast.error('Network error during request dispatch.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!passToCancel) return;
    setIsCancelling(true);

    try {
      const res = await fetch(`/api/student/gate-passes?id=${passToCancel}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        toast.success('Gate pass request cancelled successfully.');
        setPasses(prev => prev.filter(p => p.id !== passToCancel));
        setShowCancelModal(false);
        setPassToCancel(null);
      } else {
        const errData = await res.json();
        toast.error(errData.error || 'Failed to cancel request.');
      }
    } catch (err) {
      toast.error('Network error. Unable to cancel request.');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDownloadMock = (pass: StudentPass) => {
    toast.success('Preparing gate pass printable ticket layout...');
    setSelectedPass(pass);
    setShowDetailModal(true);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  // Helper to check if a pass is currently active
  const isPassActive = (pass: StudentPass) => {
    if (pass.status.toLowerCase() !== 'approved') return false;
    const now = new Date();
    const start = new Date(pass.leaveTime);
    const end = new Date(pass.returnTime);
    return now >= start && now <= end;
  };

  // Helper to get formatted status badge options
  const getStatusOptions = (pass: StudentPass) => {
    const s = pass.status.toLowerCase();
    
    if (s === 'pending') {
      return {
        bg: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30',
        label: 'Pending Approval',
        icon: Clock,
        themeColor: '#d97706',
        cardBorder: 'border-l-amber-500',
        infoText: 'Awaiting warden verification desk.'
      };
    } else if (s === 'approved') {
      const isActive = isPassActive(pass);
      if (isActive) {
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30',
          label: 'Active Outing',
          icon: Activity,
          themeColor: '#2563eb',
          cardBorder: 'border-l-blue-500',
          infoText: 'Resident currently checked out.'
        };
      }
      return {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30',
        label: 'Approved Outing',
        icon: CheckCircle2,
        themeColor: '#059669',
        cardBorder: 'border-l-emerald-500',
        infoText: 'Approved. Present ticket QR at exit.'
      };
    } else if (s === 'rejected') {
      return {
        bg: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30',
        label: 'Rejected',
        icon: XCircle,
        themeColor: '#dc2626',
        cardBorder: 'border-l-rose-500',
        infoText: 'Request rejected by Warden.'
      };
    } else {
      // completed or returned
      return {
        bg: 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
        label: 'Archived / Returned',
        icon: Archive,
        themeColor: '#64748b',
        cardBorder: 'border-l-slate-400',
        infoText: 'Outing completed. Records archived.'
      };
    }
  };

  // Helper to format date nicely
  const formatDateTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return dateStr;
    }
  };

  // Calculate Stat Counts
  const pendingCount = passes.filter(p => p.status === 'pending').length;
  const approvedCount = passes.filter(p => p.status === 'approved').length;
  const rejectedCount = passes.filter(p => p.status === 'rejected' || p.status === 'completed' || p.status === 'returned').length;

  if (isLocked) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-lg mx-auto text-center px-6 py-12">
        <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/25 flex items-center justify-center mb-6 border border-amber-200/60 dark:border-amber-900/30">
          <ShieldAlert size={32} className="text-amber-600 dark:text-amber-500" />
        </div>
        <h2 className="text-2xl font-extrabold mb-3 text-slate-800 dark:text-white">
          Digital Gate Pass System Locked
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base leading-relaxed mb-6">
          This premium digital sign-out utility is unavailable because your PG Administration is not running on a Premium PGable ERP subscription. Please notify your PG owner to upgrade.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin"></div>
          <div className="absolute inset-2 rounded-full border-4 border-indigo-100 border-b-indigo-400 animate-pulse"></div>
        </div>
        <p className="text-slate-600 dark:text-slate-400 font-bold text-sm animate-pulse">
          Retrieving digital gate registers...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-lg mx-auto text-center px-6 py-12">
        <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/25 flex items-center justify-center mb-6 border border-rose-200/60 dark:border-rose-900/30">
          <AlertCircle size={32} className="text-rose-600 dark:text-rose-500" />
        </div>
        <h2 className="text-2xl font-extrabold mb-3 text-slate-800 dark:text-white">
          Failed to Load Request Hub
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">{error}</p>
        <Button onClick={fetchStudentPasses} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl px-6 py-2 shadow-lg">
          Retry connection
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950/30 text-slate-800 dark:text-slate-200">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-8 lg:py-12 max-w-7xl mx-auto flex flex-col gap-8">
        
        {/* CSS Injections for Premium Glassmorphism and Custom Elements */}
        <style>{`
          .purple-gradient-bg {
            background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
            box-shadow: 0 10px 30px rgba(99, 102, 241, 0.2);
            position: relative;
          }

          .purple-shimmer-btn {
            background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
            box-shadow: 0 4px 14px rgba(79, 70, 229, 0.35);
            transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          }
          
          .purple-shimmer-btn:hover {
            opacity: 0.95;
            transform: translateY(-1px);
            box-shadow: 0 6px 20px rgba(79, 70, 229, 0.5);
          }

          .premium-stat-card {
            background: #ffffff;
            border: 1px solid rgba(226, 232, 240, 0.8);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02);
            transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          }
          
          .dark .premium-stat-card {
            background: rgba(15, 23, 42, 0.7);
            border: 1px solid rgba(255, 255, 255, 0.04);
            box-shadow: none;
          }

          .premium-stat-card:hover {
            transform: translateY(-4px);
            box-shadow: 0 12px 30px rgba(139, 92, 246, 0.08);
          }

          .pass-glass-card {
            background: #ffffff;
            border: 1px solid rgba(226, 232, 240, 0.8);
            box-shadow: 0 8px 30px rgba(0, 0, 0, 0.02);
            transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          }
          
          .dark .pass-glass-card {
            background: rgba(15, 23, 42, 0.65);
            border: 1px solid rgba(255, 255, 255, 0.04);
            box-shadow: none;
          }

          .pass-glass-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 12px 40px rgba(0, 0, 0, 0.05);
          }

          .perforated-left {
            border-radius: 0 9999px 9999px 0;
            left: -1px;
          }

          .perforated-right {
            border-radius: 9999px 0 0 9999px;
            right: -1px;
          }

          @media print {
            body * {
              visibility: hidden;
            }
            .printable-ticket, .printable-ticket * {
              visibility: visible;
            }
            .printable-ticket {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              border: none !important;
              box-shadow: none !important;
              background: white !important;
              color: black !important;
            }
          }
        `}</style>

        {/* 1. HERO HEADER SECTION */}
        <div className="purple-gradient-bg rounded-[24px] p-8 md:p-12 text-white shadow-2xl relative overflow-hidden text-left">
          {/* Ambient light elements */}
          <div className="absolute top-[-100px] right-[-100px] w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-[-100px] left-[-85px] w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-200 bg-clip-text text-transparent">
                My Gate Passes
              </h1>
              <p className="text-purple-100 text-sm sm:text-base max-w-xl font-medium leading-relaxed">
                Track outings, approvals, and active check-outs in real time.
              </p>
            </div>

            <div className="flex items-center gap-6">
              {/* Illustration element */}
              <div className="hidden md:flex relative w-36 h-24 items-center justify-center">
                <div className="absolute top-1 left-2 w-20 h-14 bg-white/10 rounded-xl border border-white/20 backdrop-blur-xs transform -rotate-12 flex items-center justify-center shadow-lg">
                  <Calendar className="text-white/80 w-6 h-6" />
                </div>
                <div className="absolute bottom-1 right-2 w-20 h-14 bg-white/15 rounded-xl border border-white/25 backdrop-blur-xs transform rotate-6 flex items-center justify-center shadow-lg">
                  <Key className="text-white/90 w-6 h-6" />
                </div>
              </div>
              
              <button
                onClick={() => setShowFormModal(true)}
                className="purple-shimmer-btn w-full md:w-auto text-white font-bold text-sm px-6 py-4 rounded-[14px] flex items-center justify-center gap-2 cursor-pointer border border-white/15"
              >
                <Plus size={18} />
                Request Gate Pass
              </button>
            </div>
          </div>
        </div>

        {/* 2. STATS CARDS SECTION */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Stat 1: Pending */}
          <div className="premium-stat-card bg-white dark:bg-slate-900 rounded-[24px] p-6 flex flex-col justify-between shadow-sm relative overflow-hidden border border-slate-100 dark:border-slate-800 hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Pending Requests</span>
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Clock size={22} />
              </div>
            </div>
            <div className="space-y-1 text-left">
              <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{pendingCount}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Awaiting warden review</p>
            </div>
          </div>

          {/* Stat 2: Approved & Active */}
          <div className="premium-stat-card bg-white dark:bg-slate-900 rounded-[24px] p-6 flex flex-col justify-between shadow-sm relative overflow-hidden border border-slate-100 dark:border-slate-800 hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Approved & Active</span>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Activity size={22} />
              </div>
            </div>
            <div className="space-y-1 text-left">
              <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{approvedCount}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Valid and verified outings</p>
            </div>
          </div>

          {/* Stat 3: Archived & History */}
          <div className="premium-stat-card bg-white dark:bg-slate-900 rounded-[24px] p-6 flex flex-col justify-between shadow-sm relative overflow-hidden border border-slate-100 dark:border-slate-800 hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Archived & History</span>
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-650 dark:text-slate-400">
                <Archive size={22} />
              </div>
            </div>
            <div className="space-y-1 text-left">
              <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{rejectedCount}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Past record logs</p>
            </div>
          </div>

        </div>

        {/* 3. PASSES LIST SECTION */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              My Passes
              <span className="px-2.5 py-0.5 rounded-full bg-slate-200/60 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400">
                {passes.length}
              </span>
            </h2>
          </div>

          {passes.length === 0 ? (
            /* 4. EMPTY STATE SECTION (WHEN EMPTY) */
            <div className="bg-white dark:bg-slate-900 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm p-12 text-center max-w-xl mx-auto flex flex-col items-center gap-5">
              <div className="w-24 h-24 rounded-full bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-500 mb-2">
                <svg className="w-12 h-12 text-indigo-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">No more passes found</h3>
                <p className="text-slate-505 dark:text-slate-400 text-sm leading-relaxed max-w-sm">
                  You have reached the end of your digital gate pass registry logs or haven't requested any yet.
                </p>
              </div>
              <button
                onClick={() => setShowFormModal(true)}
                className="purple-shimmer-btn text-white font-bold text-sm px-6 py-3 rounded-xl cursor-pointer"
              >
                Request Gate Pass
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {passes.map((pass) => {
                const opts = getStatusOptions(pass);
                const StatusIcon = opts.icon;

                return (
                  <div
                    key={pass.id}
                    className={`pass-glass-card bg-white dark:bg-slate-900 rounded-[24px] shadow-sm border border-slate-100 dark:border-slate-800/80 overflow-hidden border-l-[6px] ${opts.cardBorder}`}
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 p-6 md:p-8">
                      
                      {/* Left 3/4 details */}
                      <div className="lg:col-span-3 space-y-4 text-left">
                        {/* Top: Badges */}
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                            pass.type === 'night-out' 
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-300' 
                              : 'bg-sky-50 text-sky-700 dark:bg-sky-950/20 dark:text-sky-300'
                          }`}>
                            {pass.type === 'night-out' ? '🌃 Night Out' : '☀️ Day Outing'}
                          </span>
                          
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${opts.bg}`}>
                            <StatusIcon size={12} className="flex-shrink-0" />
                            {opts.label}
                          </span>

                          <span className="font-mono text-xs text-slate-400 bg-slate-50 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg border border-slate-200/40 dark:border-slate-800/40">
                            ID: #{pass.id.substring(0, 8).toUpperCase()}
                          </span>
                        </div>

                        {/* Outing Reason */}
                        <div className="space-y-1">
                          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Outing Reason</h4>
                          <p className="text-base font-bold text-slate-800 dark:text-white leading-snug">
                            {pass.reason}
                          </p>
                        </div>

                        {/* Divider Line */}
                        <div className="border-t border-slate-100 dark:border-slate-800/80 my-2"></div>

                        {/* Visual Leaving / Return Timelines */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                              <Calendar size={12} className="text-slate-400" />
                              Leaving Time
                            </span>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                              {formatDateTime(pass.leaveTime)}
                            </p>
                          </div>
                          
                          <div className="space-y-1 sm:border-l sm:border-slate-100 dark:sm:border-slate-800 sm:pl-4">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                              <Calendar size={12} className="text-slate-400" />
                              Returning Time
                            </span>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                              {formatDateTime(pass.returnTime)}
                            </p>
                          </div>
                        </div>

                        {/* Requested On Date */}
                        <div className="pt-2 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                          Requested On: {formatDateTime(pass.createdAt)}
                        </div>

                        {/* Warden Remarks */}
                        {pass.adminNote && (
                          <div className="bg-indigo-500/[0.03] dark:bg-indigo-500/[0.06] border border-indigo-500/10 rounded-xl p-4 text-left mt-2">
                            <p className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">Warden Remarks</p>
                            <p className="text-xs text-indigo-900 dark:text-indigo-300 font-medium italic mt-0.5">
                              "{pass.adminNote}"
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Right 1/4 info status box */}
                      <div className="lg:col-span-1 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800/80 pt-4 lg:pt-0 lg:pl-6 flex flex-col justify-center items-center lg:items-end text-center lg:text-right gap-3">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${opts.bg}`}>
                          <StatusIcon size={12} className="flex-shrink-0" />
                          {opts.label}
                        </span>
                        
                        <p className="text-[11px] text-slate-400 font-bold max-w-[155px] leading-normal lg:text-right">
                          {opts.infoText}
                        </p>
                      </div>

                    </div>

                    {/* Bottom Action Buttons Panel */}
                    <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/10 flex items-center justify-between gap-3">
                      
                      {pass.status.toLowerCase() === 'pending' ? (
                        <button
                          onClick={() => {
                            setPassToCancel(pass.id);
                            setShowCancelModal(true);
                          }}
                          className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 font-black px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 size={14} />
                          Cancel Request
                        </button>
                      ) : (
                        <div className="text-[10px] font-bold text-slate-450 uppercase tracking-widest flex items-center gap-1.5">
                          <CheckCircle2 size={13} className="text-indigo-600 dark:text-indigo-400" />
                          Outing Processed
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedPass(pass);
                            setShowDetailModal(true);
                          }}
                          className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 font-bold px-4 py-2.5 rounded-xl shadow-2xs flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <Eye size={14} />
                          View Pass
                        </button>

                        {pass.status.toLowerCase() === 'approved' && (
                          <button
                            onClick={() => handleDownloadMock(pass)}
                            className="text-xs text-white bg-indigo-600 hover:bg-indigo-700 font-bold px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                          >
                            <FileDown size={14} />
                            Download Pass
                          </button>
                        )}
                      </div>

                    </div>

                  </div>
                );
              })}

              {/* 4. EMPTY STATE / CTA FOOTER (AT BOTTOM OF REGISTRY LIST) */}
              <div className="bg-white dark:bg-slate-900 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm p-8 text-center max-w-lg mx-auto mt-6 flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-800/80 flex items-center justify-center text-slate-450">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-850 dark:text-white">No more passes found</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[280px] leading-relaxed mx-auto">
                    You have reached the end of your digital gate pass registry logs.
                  </p>
                </div>
                <button
                  onClick={() => setShowFormModal(true)}
                  className="purple-shimmer-btn text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  Request Gate Pass
                </button>
              </div>

            </div>
          )}
        </div>

        {/* 5. PRINTABLE TICKET / GOOGLE WALLET DETAIL MODAL */}
        {showDetailModal && selectedPass && (() => {
          const opts = getStatusOptions(selectedPass);
          const StatusIcon = opts.icon;

          return (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
              <div className="printable-ticket bg-white dark:bg-slate-900 rounded-[24px] w-full max-w-sm overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
                
                {/* Header */}
                <div className="bg-gradient-to-r from-indigo-950 to-indigo-900 p-6 text-white relative text-left">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full blur-2xl"></div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1.5">
                      <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center font-black text-indigo-300 text-sm">
                        PG
                      </div>
                      <span className="font-extrabold text-sm tracking-tight">PGable ERP</span>
                    </div>
                    <button 
                      onClick={() => {
                        setShowDetailModal(false);
                        setSelectedPass(null);
                      }}
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center font-bold text-white transition-colors cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-1 mt-4">
                    <p className="text-[10px] text-indigo-300 uppercase tracking-widest font-black">Digital Curfew Gate Ticket</p>
                    <h3 className="text-xl font-extrabold tracking-tight">
                      {selectedPass.type === 'night-out' ? 'Night Out Pass' : 'Day Outing Pass'}
                    </h3>
                  </div>
                </div>

                {/* Details */}
                <div className="p-6 pb-2 space-y-4 text-left">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Student Name</p>
                      <p className="text-sm font-extrabold text-slate-800 dark:text-white mt-0.5">{studentName}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Student ID</p>
                      <p className="text-sm font-extrabold text-slate-800 dark:text-white mt-0.5">{studentId}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <div>
                      <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Depart Time</p>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5">{formatDateTime(selectedPass.leaveTime)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Return Time</p>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5">{formatDateTime(selectedPass.returnTime)}</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1">
                    <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Checkout Reason</p>
                    <p className="text-xs text-slate-700 dark:text-slate-350 font-bold leading-relaxed">{selectedPass.reason}</p>
                  </div>
                </div>

                {/* Ticket Separator */}
                <div className="relative flex items-center my-4 py-2 px-6">
                  <div className="absolute w-5 h-8 bg-slate-900/60 perforated-left z-10"></div>
                  <div className="w-full border-t-2 border-dashed border-slate-200 dark:border-slate-800"></div>
                  <div className="absolute w-5 h-8 bg-slate-900/60 perforated-right z-10"></div>
                </div>

                {/* Scanner/QR details */}
                <div className="px-6 pb-6 text-center space-y-5 flex-1 flex flex-col justify-between">
                  
                  <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 mx-auto rounded-full text-xs font-black border border-slate-100 dark:border-slate-850 bg-slate-50 dark:bg-slate-800">
                    <div className="w-2.5 h-2.5 rounded-full animate-ping" style={{ backgroundColor: opts.themeColor }}></div>
                    <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-bold">
                      <StatusIcon size={12} className="text-indigo-650 dark:text-indigo-400" />
                      Status: {opts.label}
                    </span>
                  </div>

                  {selectedPass.status.toLowerCase() === 'approved' ? (
                    <div className="bg-slate-50 dark:bg-slate-800/35 border border-slate-100 dark:border-slate-800/80 rounded-[20px] p-4 flex flex-col items-center justify-center gap-3">
                      <QrCode size={100} className="text-indigo-950 dark:text-white" />
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Digital Boarding Code</p>
                        <p className="text-[11px] font-mono font-black text-indigo-600 dark:text-indigo-400">
                          PASS-{selectedPass.id.substring(0, 12).toUpperCase()}
                        </p>
                        <p className="text-[9px] text-slate-400 font-medium">Present barcode/code at the front gate for verification</p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-50 dark:bg-slate-800/35 border border-slate-100 dark:border-slate-800/80 rounded-[20px] p-6 flex flex-col items-center justify-center text-slate-400 gap-2">
                      <QrCode size={64} className="opacity-20" />
                      <p className="text-xs font-bold">Sign-out QR Code Locked</p>
                      <p className="text-[10px] max-w-[200px] leading-relaxed">
                        Barcode will generate dynamically once request approval status becomes active.
                      </p>
                    </div>
                  )}

                  <button
                    onClick={() => window.print()}
                    className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold py-3.5 rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer border border-slate-250/20 dark:border-slate-700/20"
                  >
                    <FileDown size={14} />
                    Print Outing Ticket
                  </button>

                </div>
              </div>
            </div>
          );
        })()}

        {/* 6. REQUEST FORM MODAL */}
        {showFormModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 rounded-[24px] w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
              
              {/* Header */}
              <div className="bg-slate-50 dark:bg-slate-800 px-6 py-5 border-b border-slate-150 dark:border-slate-800/80 flex items-center justify-between text-left">
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Request Outing Pass
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-450 mt-0.5 font-bold">
                    Register departure logs for Warden approval.
                  </p>
                </div>
                <button
                  onClick={() => setShowFormModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-200/50 dark:bg-slate-750 hover:bg-slate-200 hover:scale-105 transition-all flex items-center justify-center font-bold text-slate-500 dark:text-slate-455 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmitRequest}>
                <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto text-left">
                  
                  {/* Category Option */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-505 dark:text-slate-400 uppercase tracking-wider">Outing Category</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPassType('outing')}
                        className={`py-3.5 px-4 rounded-xl border-2 font-bold text-xs transition-all flex flex-col items-center justify-center gap-2 cursor-pointer ${
                          passType === 'outing'
                            ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30 shadow-sm'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-2xl">☀️</span>
                        Day Outing
                      </button>
                      <button
                        type="button"
                        onClick={() => setPassType('night-out')}
                        className={`py-3.5 px-4 rounded-xl border-2 font-bold text-xs transition-all flex flex-col items-center justify-center gap-2 cursor-pointer ${
                          passType === 'night-out'
                            ? 'border-indigo-650 bg-indigo-50/50 text-indigo-750 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30 shadow-sm'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-650 dark:border-slate-800 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-2xl">🌃</span>
                        Night Out
                      </button>
                    </div>
                  </div>

                  {/* Stated Reason */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-505 dark:text-slate-400 uppercase tracking-wider">Stated Reason for Checkout</label>
                    <input
                      type="text"
                      placeholder="e.g. Going home for weekend / Library study session"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 outline-none font-bold transition-all"
                      required
                    />
                  </div>

                  {/* Departure Time */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-550 dark:text-slate-400 uppercase tracking-wider">Departure Date & Time</label>
                    <input
                      type="datetime-local"
                      value={leaveTime}
                      onChange={(e) => setLeaveTime(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 outline-none font-bold transition-all"
                      required
                    />
                  </div>

                  {/* Expected Return */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-550 dark:text-slate-400 uppercase tracking-wider">Expected Return Date & Time</label>
                    <input
                      type="datetime-local"
                      value={returnTime}
                      onChange={(e) => setReturnTime(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-650 focus:ring-4 focus:ring-indigo-600/10 outline-none font-bold transition-all"
                      required
                    />
                  </div>

                  {/* Info Note */}
                  <div className="bg-slate-50 dark:bg-slate-800/45 border border-slate-100 dark:border-slate-800/80 rounded-xl p-4 flex gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <Info size={18} className="text-indigo-500 flex-shrink-0 mt-0.5" />
                    <p className="leading-relaxed font-bold">
                      Warden guidelines require checkout reasons to be specific. Approvals automatically link to front gate turnstiles once authorized.
                    </p>
                  </div>

                </div>

                {/* Modal Footer */}
                <div className="bg-slate-50 dark:bg-slate-800 px-6 py-4 border-t border-slate-150 dark:border-slate-800/80 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowFormModal(false)}
                    className="px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-extrabold text-xs hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors cursor-pointer"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="purple-shimmer-btn text-white font-bold px-5 py-3 rounded-xl text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer border border-indigo-500/10"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        Submitting request...
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        Submit Request
                      </>
                    )}
                  </button>
                </div>
              </form>

            </div>
          </div>
        )}

        {/* 7. CANCEL CONFIRMATION DIALOG MODAL */}
        {showCancelModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 rounded-[24px] w-full max-w-sm overflow-hidden border border-slate-100 dark:border-slate-800 shadow-2xl p-6 space-y-5 text-center">
              
              <div className="w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-950/20 flex items-center justify-center text-rose-600 dark:text-rose-400 mx-auto border border-rose-200/20">
                <Trash2 size={26} />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  Cancel Outing Request?
                </h3>
                <p className="text-xs text-slate-505 dark:text-slate-400 leading-relaxed font-bold">
                  Are you sure you want to delete this pending gate pass request? This record will be permanently deleted and cannot be recovered.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCancelModal(false);
                    setPassToCancel(null);
                  }}
                  className="flex-1 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-350 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  disabled={isCancelling}
                >
                  No, Keep
                </button>
                <button
                  type="button"
                  onClick={handleCancelRequest}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-3.5 rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer border border-rose-500/10"
                  disabled={isCancelling}
                >
                  {isCancelling ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    'Yes, Cancel'
                  )}
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
