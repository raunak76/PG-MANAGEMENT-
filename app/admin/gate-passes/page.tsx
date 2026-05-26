'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  Sparkles, CheckCircle2, XCircle, Clock, ShieldCheck, 
  MapPin, Calendar, FileText, ArrowRight, UserCheck, Loader2, 
  AlertCircle, Search, Filter, Plus, User, Compass, History, 
  CheckSquare, ArrowUpRight, Check, CheckCircle, Info
} from 'lucide-react';
import { SubscriptionLock } from '@/components/admin/SubscriptionLock';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

interface GatePass {
  id: string;
  studentId: string;
  studentName: string;
  avatarUrl?: string;
  phone: string;
  type: string; // outing, night-out
  reason: string;
  leaveTime: string;
  returnTime: string;
  duration: string;
  status: string; // pending, approved, rejected, completed
  adminNote: string;
  approvedBy: string;
  createdAt: string;
}

interface StudentDropdownItem {
  id: string;
  name: string;
  studentId: string;
  phone?: string;
}

export default function AdminGatePassesPage() {
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Core records list
  const [passes, setPasses] = useState<GatePass[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'active' | 'archived'>('pending');

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'outing' | 'night-out'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'completed'>('all');
  const [timeFilter, setTimeFilter] = useState<'all' | 'today' | 'week'>('all');

  // Decision Modal State
  const [selectedPass, setSelectedPass] = useState<GatePass | null>(null);
  const [decisionType, setDecisionType] = useState<'approved' | 'rejected' | 'completed'>('approved');
  const [adminNote, setAdminNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Gate Pass Entry Modal State
  const [showNewModal, setShowNewModal] = useState(false);
  const [studentsList, setStudentsList] = useState<StudentDropdownItem[]>([
    { id: 's1', name: 'Aarav Sharma', studentId: 'STU-20984', phone: '9876543210' },
    { id: 's2', name: 'Rohan Mehta', studentId: 'STU-21043', phone: '9988776655' },
    { id: 's3', name: 'Sneha Patel', studentId: 'STU-21159', phone: '9123456789' },
    { id: 's4', name: 'Priya Verma', studentId: 'STU-21290', phone: '9001122334' },
  ]);
  const [newStudentId, setNewStudentId] = useState('');
  const [newType, setNewType] = useState('outing');
  const [newReason, setNewReason] = useState('');
  const [newLeaveTime, setNewLeaveTime] = useState('');
  const [newReturnTime, setNewReturnTime] = useState('');
  const [newInitialStatus, setNewInitialStatus] = useState('approved'); // Default approved if created by warden
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchPasses();
    fetchStudents();
  }, []);

  async function fetchPasses() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/gate-passes');
      if (res.status === 403) {
        setIsLocked(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setPasses(data);
        setError(null);
      } else {
        setError('Failed to fetch gate passes roster.');
      }
    } catch (err) {
      setError('Connection failed. Please check network and try again.');
    } finally {
      setLoading(false);
    }
  }

  async function fetchStudents() {
    try {
      const res = await fetch('/api/admin/students');
      if (res.ok) {
        const data = await res.json();
        const parsedList = Array.isArray(data) ? data : (data.students || []);
        if (parsedList.length > 0) {
          setStudentsList(parsedList.map((s: any) => ({
            id: s.id,
            name: s.name,
            studentId: s.studentId || s.enrollmentId || 'STU-ID',
            phone: s.phone || '9988776655'
          })));
          setNewStudentId(parsedList[0].id);
        } else {
          setNewStudentId('s1');
        }
      }
    } catch (err) {
      console.warn('Unable to query active student directory:', err);
    }
  }

  const handleOpenDecisionModal = (pass: GatePass, type: 'approved' | 'rejected' | 'completed') => {
    setSelectedPass(pass);
    setDecisionType(type);
    setAdminNote(pass.adminNote || '');
  };

  const handleConfirmDecision = async () => {
    if (!selectedPass) return;
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/admin/gate-passes/${selectedPass.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: decisionType,
          adminNote: adminNote.trim()
        })
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Gate pass status successfully updated to ${decisionType}!`);
        
        // Update local list instantly
        setPasses(prev => 
          prev.map(p => {
            if (p.id === selectedPass.id) {
              const updatedStatus = decisionType;
              const approvedBy = updatedStatus === 'approved' || updatedStatus === 'completed' ? 'Head Warden' : 'Warden Office';
              return { 
                ...p, 
                status: updatedStatus, 
                adminNote: adminNote.trim(),
                approvedBy: approvedBy
              };
            }
            return p;
          })
        );
        setSelectedPass(null);
        setAdminNote('');
      } else {
        toast.error('Failed to update gate pass status.');
      }
    } catch (error) {
      toast.error('Network error updating gate pass.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreatePass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentId || !newReason || !newLeaveTime || !newReturnTime) {
      toast.error('Please fill in all checkout parameters.');
      return;
    }
    setIsCreating(true);

    try {
      const res = await fetch('/api/admin/gate-passes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: newStudentId,
          type: newType,
          reason: newReason,
          leaveTime: newLeaveTime,
          returnTime: newReturnTime,
          status: newInitialStatus
        })
      });

      if (res.ok) {
        const data = await res.json();
        toast.success('Digital gate pass registered successfully.');
        if (data.pass) {
          setPasses(prev => [data.pass, ...prev]);
        }
        setShowNewModal(false);
        setNewReason('');
        setNewLeaveTime('');
        setNewReturnTime('');
      } else {
        const errData = await res.json();
        toast.error(errData.error || 'Failed to record entry.');
      }
    } catch (err) {
      toast.error('Network issue posting gate pass.');
    } finally {
      setIsCreating(false);
    }
  };

  // Helper to color student initials avatars
  const getAvatarBgColor = (name: string) => {
    const code = name.charCodeAt(0) % 5;
    const colors = [
      'linear-gradient(135deg, #3b82f6, #1d4ed8)', // Blue
      'linear-gradient(135deg, #10b981, #047857)', // Green
      'linear-gradient(135deg, #f59e0b, #b45309)', // Amber
      'linear-gradient(135deg, #ec4899, #be185d)', // Pink
      'linear-gradient(135deg, #8b5cf6, #6d28d9)', // Violet
    ];
    return colors[code];
  };

  // Tab filtered base lists
  const pendingPasses = passes.filter(p => p.status === 'pending');
  const activePasses = passes.filter(p => p.status === 'approved');
  const archivedPasses = passes.filter(p => p.status === 'rejected' || p.status === 'completed');

  // Filter list based on selected Tab + search and dropdowns
  const currentTabBase = activeTab === 'pending' 
    ? pendingPasses 
    : activeTab === 'active' 
      ? activePasses 
      : archivedPasses;

  const filteredPasses = currentTabBase.filter(p => {
    // 1. Search Query filter (matches student name, roll number, reason, phone)
    const matchesSearch = searchQuery === '' || 
      p.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.reason.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.phone.includes(searchQuery);

    // 2. Outing Type category filter
    const matchesCategory = categoryFilter === 'all' || p.type === categoryFilter;

    // 3. Status filter
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;

    // 4. Time filter (today, this week)
    let matchesTime = true;
    if (timeFilter === 'today') {
      const todayStr = new Date().toDateString();
      const leaveStr = new Date(p.leaveTime).toDateString();
      matchesTime = (leaveStr === todayStr);
    } else if (timeFilter === 'week') {
      const oneWeekAgo = new Date(Date.now() - 7 * 86400000);
      matchesTime = (new Date(p.leaveTime) >= oneWeekAgo);
    }

    return matchesSearch && matchesCategory && matchesStatus && matchesTime;
  });

  if (isLocked) {
    return (
      <SubscriptionLock
        featureName="Digital Gate Passes System"
        requiredPlan="Premium Plan"
        description="Replace physical register check-outs. Allow students to submit night-out requests directly from their phones for instant admin/warden authorization."
      />
    );
  }

  if (loading) {
    return (
      <div className="gate-loading-container">
        <Loader2 size={40} className="animate-spin text-primary" />
        <p className="gate-loading-text">Retrieving gate registers...</p>
        <style>{`
          .gate-loading-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 60vh;
            gap: 1rem;
          }
          .gate-loading-text {
            color: var(--on-surface-variant);
            font-weight: 600;
          }
        `}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="gate-error-container">
        <div className="gate-error-icon-wrapper">
          <AlertCircle size={32} />
        </div>
        <h2 className="gate-error-title">Failed to Load Gate Pass Registry</h2>
        <p className="gate-error-msg">{error}</p>
        <Button onClick={fetchPasses} className="gate-btn-primary">Retry connection</Button>
        <style>{`
          .gate-error-container {
            padding: 3rem 2rem;
            max-width: 600px;
            margin: 4rem auto;
            text-align: center;
            background: var(--surface-card);
            border: 1px solid var(--surface-container);
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-card);
          }
          .gate-error-icon-wrapper {
            width: 64px;
            height: 64px;
            border-radius: 50%;
            background: #fee2e2;
            color: #dc2626;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 1.5rem;
          }
          .gate-error-title {
            font-size: 1.25rem;
            font-weight: 800;
            margin-bottom: 0.5rem;
            color: var(--on-surface);
          }
          .gate-error-msg {
            color: var(--on-surface-variant);
            font-size: 0.95rem;
            margin-bottom: 1.5rem;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="gate-container">
      
      {/* ─── Stylesheet ─────────────────────────────────────────────────────────── */}
      <style>{`
        .gate-container {
          padding: 2rem;
          max-width: 1280px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 1.75rem;
          animation: fadeIn 0.4s ease-out;
        }

        .gate-breadcrumbs {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.8rem;
          color: var(--on-surface-variant);
          font-weight: 600;
          letter-spacing: 0.02em;
        }
        .gate-breadcrumbs .separator {
          color: var(--outline-variant);
        }
        .gate-breadcrumbs .current {
          color: var(--primary);
        }

        .gate-header-section {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1.5rem;
          border-bottom: 1px solid var(--surface-container);
          padding-bottom: 1.5rem;
        }

        .gate-title-block {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }
        .gate-tag {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.25rem 0.65rem;
          background: var(--surface-low);
          color: var(--primary);
          border-radius: var(--radius-sm);
          font-size: 0.7rem;
          font-weight: 800;
          width: fit-content;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border: 1px solid var(--outline-variant);
        }
        .gate-title {
          font-size: 1.85rem;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--on-surface);
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin: 0.2rem 0;
        }
        .gate-subtitle {
          font-size: 0.9rem;
          color: var(--on-surface-variant);
        }

        .gate-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.65rem 1.25rem;
          background: var(--primary);
          color: white;
          border-radius: var(--radius-md);
          font-weight: 700;
          font-size: 0.85rem;
          border: none;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: var(--shadow-card);
        }
        .gate-btn-primary:hover {
          background: var(--primary-dark);
          transform: translateY(-1px);
        }

        /* Summary Cards Grid */
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 1.25rem;
        }
        .summary-card {
          padding: 1.5rem;
          background: var(--surface-card);
          border: 1px solid var(--surface-container);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-ambient);
          display: flex;
          align-items: center;
          justify-content: space-between;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
        }
        .summary-card:hover {
          transform: translateY(-3px);
          box-shadow: var(--shadow-card);
        }
        .summary-card.pending {
          border-left: 4px solid var(--warning);
        }
        .summary-card.active {
          border-left: 4px solid var(--success);
        }
        .summary-card.archived {
          border-left: 4px solid var(--primary);
        }

        .summary-details {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        .summary-label {
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--on-surface-variant);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .summary-count {
          font-size: 2.25rem;
          font-weight: 800;
          color: var(--on-surface);
          line-height: 1;
        }
        .summary-subtext {
          font-size: 0.75rem;
          color: var(--on-surface-variant);
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }

        .summary-icon-wrapper {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
        }
        .summary-card.pending .summary-icon-wrapper {
          background: #fef3c7;
          color: var(--warning);
        }
        .summary-card.active .summary-icon-wrapper {
          background: #d1fae5;
          color: var(--success);
        }
        .summary-card.archived .summary-icon-wrapper {
          background: #dbeafe;
          color: var(--primary);
        }

        /* Pulsing Live indicators */
        .pulse-indicator {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          color: var(--success);
          font-weight: 600;
        }
        .pulse-dot {
          width: 8px;
          height: 8px;
          background: var(--success);
          border-radius: 50%;
          display: inline-block;
          animation: pulse-dot 1.5s infinite;
        }

        /* Filter Toolbar */
        .filter-toolbar {
          padding: 1.25rem;
          background: var(--surface-card);
          border: 1px solid var(--surface-container);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-ambient);
        }
        .filter-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }

        .search-input-wrapper {
          position: relative;
        }
        .search-icon {
          position: absolute;
          left: 0.875rem;
          top: 50%;
          transform: translateY(-50%);
          color: var(--outline);
          pointer-events: none;
        }
        .search-input {
          width: 100%;
          padding: 0.625rem 1rem 0.625rem 2.25rem;
          background: var(--surface-low);
          border: 2px solid transparent;
          border-radius: var(--radius-md);
          color: var(--on-surface);
          font-size: 0.85rem;
          outline: none;
          transition: all 0.2s;
          box-sizing: border-box;
        }
        .search-input:focus {
          background: var(--surface-card);
          border-color: rgba(0, 96, 173, 0.3);
          box-shadow: 0 0 0 4px rgba(0, 96, 173, 0.08);
        }

        .filter-select {
          width: 100%;
          padding: 0.625rem 1rem;
          background: var(--surface-low);
          border: 2px solid transparent;
          border-radius: var(--radius-md);
          color: var(--on-surface);
          font-size: 0.85rem;
          outline: none;
          cursor: pointer;
          transition: all 0.2s;
          appearance: none;
          box-sizing: border-box;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23747c80' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19.5 8.25l-7.5 7.5-7.5-7.5'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 1rem center;
          background-size: 1.1rem;
        }
        .filter-select:focus {
          background: var(--surface-card);
          border-color: rgba(0, 96, 173, 0.3);
          box-shadow: 0 0 0 4px rgba(0, 96, 173, 0.08);
        }

        /* Tabs Row */
        .tabs-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
          border-bottom: 2px solid var(--surface-container);
          padding-bottom: 0.85rem;
          margin-top: 0.5rem;
        }
        .tabs-container {
          display: flex;
          background: var(--surface-low);
          padding: 0.25rem;
          border-radius: var(--radius-md);
          border: 1px solid var(--surface-container);
          gap: 0.15rem;
        }
        .tab-btn {
          padding: 0.5rem 1.15rem;
          border-radius: var(--radius-sm);
          border: none;
          background: transparent;
          color: var(--on-surface-variant);
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 0.4rem;
          transition: all 0.2s ease;
        }
        .tab-btn.active {
          background: var(--surface-card);
          color: var(--primary);
          box-shadow: var(--shadow-card);
        }
        .tab-badge {
          font-size: 0.7rem;
          background: var(--surface-container);
          color: var(--on-surface-variant);
          padding: 0.1rem 0.4rem;
          border-radius: var(--radius-sm);
          font-weight: 700;
        }
        .tab-btn.active .tab-badge {
          background: var(--primary);
          color: white;
        }
        .tabs-info-text {
          font-size: 0.8rem;
          color: var(--on-surface-variant);
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-weight: 600;
        }

        /* Responsive Table Container */
        .table-container {
          background: var(--surface-card);
          border: 1px solid var(--surface-container);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-ambient);
          overflow: hidden;
        }
        .premium-table {
          width: 100%;
          border-collapse: collapse;
        }
        .premium-table th {
          padding: 1rem 1.25rem;
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--on-surface-variant);
          background: var(--surface-low);
          border-bottom: 1px solid var(--surface-container);
          text-align: left;
        }
        .premium-table td {
          padding: 1.15rem 1.25rem;
          vertical-align: middle;
          border-bottom: 1px solid var(--surface-low);
          color: var(--on-surface);
        }
        .premium-table tr:last-child td {
          border-bottom: none;
        }
        .premium-table tr {
          transition: background 0.2s ease;
        }
        .premium-table tr:hover {
          background: var(--surface-low);
        }

        /* Avatar initials */
        .student-avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 800;
          font-size: 0.85rem;
          box-shadow: var(--shadow-ambient);
        }
        .student-name-block {
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }
        .student-name {
          font-weight: 700;
          color: var(--on-surface);
          font-size: 0.9rem;
        }
        .student-meta {
          font-size: 0.72rem;
          color: var(--on-surface-variant);
        }

        /* Category Badges */
        .category-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          padding: 0.25rem 0.55rem;
          border-radius: var(--radius-sm);
          font-size: 0.72rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          width: fit-content;
        }
        .category-badge.outing {
          color: var(--primary);
          background: #e0f2fe;
          border: 1px solid #bae6fd;
        }
        .category-badge.night-out {
          color: var(--tertiary);
          background: #f3e8ff;
          border: 1px solid #e9d5ff;
        }

        .reason-cell {
          font-size: 0.85rem;
          color: var(--on-surface-variant);
          max-width: 200px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Timeline and Duration */
        .timeline-block {
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
        }
        .timeline-range {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.82rem;
          font-weight: 600;
          color: var(--on-surface);
        }
        .timeline-duration {
          font-size: 0.72rem;
          color: var(--on-surface-variant);
          font-weight: 500;
        }

        /* Status Pills */
        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.25rem 0.55rem;
          border-radius: var(--radius-sm);
          font-size: 0.72rem;
          font-weight: 800;
          text-transform: uppercase;
          width: fit-content;
        }
        .status-badge.pending {
          color: var(--warning);
          background: #fef3c7;
          border: 1px solid #fde68a;
        }
        .status-badge.approved {
          color: var(--success);
          background: #d1fae5;
          border: 1px solid #a7f3d0;
        }
        .status-badge.rejected {
          color: var(--error);
          background: #fee2e2;
          border: 1px solid #fecaca;
        }
        .status-badge.completed {
          color: var(--on-surface-variant);
          background: var(--surface-container);
          border: 1px solid var(--outline-variant);
        }

        .auth-author {
          font-weight: 600;
          color: var(--on-surface);
          font-size: 0.85rem;
        }
        .auth-note {
          font-size: 0.7rem;
          color: var(--on-surface-variant);
          font-style: italic;
          margin-top: 0.1rem;
          max-width: 150px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Action Buttons */
        .action-btn-group {
          display: flex;
          gap: 0.4rem;
          justify-content: flex-end;
        }
        .action-btn {
          padding: 0.4rem 0.75rem;
          border-radius: var(--radius-sm);
          font-weight: 700;
          font-size: 0.75rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 0.25rem;
          border: none;
          transition: all 0.15s ease;
        }
        .action-btn.approve {
          background: var(--success);
          color: white;
        }
        .action-btn.approve:hover {
          background: #15653b;
        }
        .action-btn.reject {
          background: transparent;
          border: 1px solid rgba(168, 56, 54, 0.4);
          color: var(--error);
        }
        .action-btn.reject:hover {
          background: rgba(168, 56, 54, 0.05);
        }
        .action-btn.return {
          background: var(--surface-container);
          color: var(--on-surface);
          border: 1px solid var(--outline-variant);
        }
        .action-btn.return:hover {
          background: var(--outline-variant);
        }
        .action-btn.details {
          background: transparent;
          color: var(--primary);
          padding: 0.4rem;
        }
        .action-btn.details:hover {
          background: var(--surface-low);
        }
        .logged-label {
          font-size: 0.72rem;
          color: var(--outline);
          padding: 0.4rem;
          font-weight: 700;
        }

        /* Mobile layout styling */
        .mobile-card-list {
          display: none;
          flex-direction: column;
          gap: 1rem;
        }
        .mobile-gate-card {
          background: var(--surface-card);
          border: 1px solid var(--surface-container);
          border-radius: var(--radius-lg);
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          box-shadow: var(--shadow-ambient);
        }
        .mobile-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .mobile-card-details-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .mobile-card-info-box {
          background: var(--surface-low);
          padding: 0.65rem 0.85rem;
          border-radius: var(--radius-md);
          font-size: 0.8rem;
          color: var(--on-surface-variant);
        }
        .mobile-dates-grid {
          display: grid;
          grid-template-columns: auto 1fr;
          gap: 0.35rem 0.75rem;
          font-size: 0.78rem;
          color: var(--on-surface-variant);
          padding-left: 0.25rem;
        }
        .mobile-dates-label {
          color: var(--outline);
          font-weight: 600;
        }
        .mobile-dates-value {
          color: var(--on-surface);
          font-weight: 700;
        }
        .mobile-actions-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.5rem;
          margin-top: 0.25rem;
        }
        .mobile-btn-full {
          width: 100%;
          justify-content: center;
          padding: 0.55rem;
          font-size: 0.8rem;
        }

        /* Bottom Guideline Card */
        .guideline-card {
          padding: 2rem;
          background: var(--surface-card);
          border: 1px solid var(--surface-container);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-ambient);
        }
        .guideline-layout {
          display: grid;
          grid-template-columns: 1fr 2fr;
          gap: 2.5rem;
          align-items: center;
        }
        .guideline-illustration {
          display: flex;
          justify-content: center;
          color: var(--primary);
          opacity: 0.95;
        }
        .guideline-content {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .guideline-title {
          font-size: 1.25rem;
          font-weight: 800;
          color: var(--on-surface);
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .guideline-list {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .guideline-item {
          display: flex;
          align-items: flex-start;
          gap: 0.65rem;
          font-size: 0.85rem;
          color: var(--on-surface-variant);
          line-height: 1.4;
        }
        .guideline-item svg {
          color: var(--primary);
          flex-shrink: 0;
          margin-top: 0.15rem;
        }

        /* Glassmorphic overlay modals */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(10, 22, 40, 0.45);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 999;
          padding: 1.5rem;
          box-sizing: border-box;
        }
        .modal-card {
          background: var(--surface-card);
          border: 1px solid var(--surface-container);
          border-radius: var(--radius-xl);
          width: 100%;
          max-width: 480px;
          box-shadow: var(--shadow-elevated);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .modal-header {
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid var(--surface-container);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .modal-title-wrapper {
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }
        .modal-title {
          font-size: 1.1rem;
          font-weight: 800;
          color: var(--on-surface);
          margin: 0;
        }
        .modal-subtitle {
          font-size: 0.75rem;
          color: var(--on-surface-variant);
          margin: 0;
        }
        .modal-close-btn {
          border: none;
          background: none;
          cursor: pointer;
          font-size: 1.5rem;
          color: var(--outline);
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0.25rem;
          border-radius: 50%;
          transition: background 0.2s, color 0.2s;
        }
        .modal-close-btn:hover {
          background: var(--surface-low);
          color: var(--on-surface);
        }

        .modal-body {
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .modal-reason-preview {
          background: var(--surface-low);
          padding: 0.85rem 1.15rem;
          border-radius: var(--radius-md);
          border: 1px solid var(--surface-container);
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        .modal-preview-label {
          font-size: 0.72rem;
          color: var(--on-surface-variant);
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .modal-preview-text {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--on-surface);
        }

        .modal-form-group {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }
        .modal-label {
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--on-surface-variant);
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }
        .modal-textarea {
          width: 100%;
          background: var(--surface-low);
          border: 2px solid transparent;
          border-radius: var(--radius-md);
          padding: 0.75rem 1rem;
          color: var(--on-surface);
          font-family: inherit;
          font-size: 0.85rem;
          min-height: 90px;
          outline: none;
          resize: vertical;
          box-sizing: border-box;
          transition: all 0.2s;
        }
        .modal-textarea:focus {
          background: var(--surface-card);
          border-color: rgba(0, 96, 173, 0.3);
          box-shadow: 0 0 0 4px rgba(0, 96, 173, 0.08);
        }
        .modal-input {
          width: 100%;
          background: var(--surface-low);
          border: 2px solid transparent;
          border-radius: var(--radius-md);
          padding: 0.65rem 1rem;
          color: var(--on-surface);
          font-family: inherit;
          font-size: 0.85rem;
          outline: none;
          box-sizing: border-box;
          transition: all 0.2s;
        }
        .modal-input:focus {
          background: var(--surface-card);
          border-color: rgba(0, 96, 173, 0.3);
          box-shadow: 0 0 0 4px rgba(0, 96, 173, 0.08);
        }

        .modal-footer {
          padding: 1.15rem 1.5rem;
          border-top: 1px solid var(--surface-container);
          display: flex;
          justify-content: flex-end;
          gap: 0.75rem;
          background: var(--surface-low);
        }
        .modal-btn-cancel {
          padding: 0.55rem 1.15rem;
          background: var(--surface-card);
          border: 1px solid var(--outline-variant);
          border-radius: var(--radius-md);
          color: var(--on-surface-variant);
          font-weight: 700;
          font-size: 0.8rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .modal-btn-cancel:hover {
          background: var(--surface-low);
        }

        .modal-btn-confirm {
          padding: 0.55rem 1.25rem;
          border: none;
          border-radius: var(--radius-md);
          color: white;
          font-weight: 800;
          font-size: 0.8rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 0.35rem;
          box-shadow: var(--shadow-card);
        }
        .modal-btn-confirm.approve { background: var(--success); }
        .modal-btn-confirm.approve:hover { background: #15653b; }
        .modal-btn-confirm.reject { background: var(--error); }
        .modal-btn-confirm.reject:hover { background: #7d2625; }
        .modal-btn-confirm.complete { background: var(--primary); }
        .modal-btn-confirm.complete:hover { background: var(--primary-dark); }

        .radio-options-row {
          display: flex;
          gap: 1.25rem;
          margin-top: 0.2rem;
        }
        .radio-label {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          cursor: pointer;
          font-size: 0.85rem;
          color: var(--on-surface);
          font-weight: 600;
        }
        .radio-input {
          cursor: pointer;
          accent-color: var(--primary);
        }

        /* Media queries */
        @media (max-width: 1024px) {
          .desktop-only { display: none !important; }
          .mobile-only { display: block !important; }
          .mobile-card-list { display: flex !important; }
          .gate-header-section { align-items: stretch; flex-direction: column; gap: 1rem; }
          .gate-btn-primary { justify-content: center; }
          .summary-grid { grid-template-columns: 1fr; }
          .filter-grid { grid-template-columns: 1fr; }
          .tabs-row { flex-direction: column; align-items: stretch; gap: 0.85rem; }
          .tabs-container { justify-content: space-around; }
          .tab-btn { flex: 1; justify-content: center; padding: 0.5rem 0.5rem; font-size: 0.78rem; }
          .guideline-layout { grid-template-columns: 1fr; }
          .guideline-illustration { display: none; }
          .guideline-list { grid-template-columns: 1fr; }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* ─── Breadcrumb Roster navigation ─── */}
      <div className="gate-breadcrumbs">
        <span>Admin</span>
        <span className="separator">/</span>
        <span className="current">Digital Gate Pass Hub</span>
      </div>

      {/* ─── Top Header Section ─── */}
      <div className="gate-header-section">
        <div className="gate-title-block">
          <span className="gate-tag">
            <Sparkles size={11} /> Smart Gatekeeper
          </span>
          <h1 className="gate-title">
            <MapPin size={28} className="text-primary" />
            Digital Gate Pass Hub
          </h1>
          <p className="gate-subtitle">
            Authorize resident leave curfews, track active checked-out outings, and log archived returns.
          </p>
        </div>

        <button onClick={() => setShowNewModal(true)} className="gate-btn-primary">
          <Plus size={16} />
          Create New Pass
        </button>
      </div>

      {/* ─── Summary Analytics Cards Grid ─── */}
      <div className="summary-grid">
        
        {/* Pending Card */}
        <div className="summary-card pending">
          <div className="summary-details">
            <span className="summary-label">Pending Requests</span>
            <span className="summary-count">{pendingPasses.length}</span>
            <span className="summary-subtext">Needs Warden action</span>
          </div>
          <div className="summary-icon-wrapper">
            <Clock size={20} />
          </div>
        </div>

        {/* Active Card */}
        <div className="summary-card active">
          <div className="summary-details">
            <span className="summary-label">Active Outings</span>
            <span className="summary-count">{activePasses.length}</span>
            <span className="summary-subtext">
              <span className="pulse-indicator">
                <span className="pulse-dot" />
                Currently checked out
              </span>
            </span>
          </div>
          <div className="summary-icon-wrapper">
            <Compass size={20} />
          </div>
        </div>

        {/* Archived Card */}
        <div className="summary-card archived">
          <div className="summary-details">
            <span className="summary-label">Archived Passes</span>
            <span className="summary-count">{archivedPasses.length}</span>
            <span className="summary-subtext">Completed log archives</span>
          </div>
          <div className="summary-icon-wrapper">
            <History size={20} />
          </div>
        </div>

      </div>

      {/* ─── Filter Control Card Section ─── */}
      <div className="filter-toolbar">
        <div className="filter-grid">
          
          {/* Search box */}
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search student name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          {/* Category drop */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className="filter-select"
            >
              <option value="all">All Outing Categories</option>
              <option value="outing">☀️ Day Outing</option>
              <option value="night-out">🌃 Night Out</option>
            </select>
          </div>

          {/* Time drop */}
          <div>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as any)}
              className="filter-select"
            >
              <option value="all">All Timelines</option>
              <option value="today">Leaving Today</option>
              <option value="week">Past 7 Days</option>
            </select>
          </div>

          {/* Status drop (Only active on Archives) */}
          {activeTab === 'archived' && (
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="filter-select"
              >
                <option value="all">All Roster Statuses</option>
                <option value="completed">Completed Returns</option>
                <option value="rejected">Rejected Passes</option>
              </select>
            </div>
          )}

        </div>
      </div>

      {/* ─── Tabs Toggle Section ─── */}
      <div className="tabs-row">
        <div className="tabs-container">
          {[
            { id: 'pending', label: '⌛ Pending', count: pendingPasses.length },
            { id: 'active', label: '🟢 Active Outings', count: activePasses.length },
            { id: 'archived', label: '📚 History Log', count: archivedPasses.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setStatusFilter('all'); 
              }}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            >
              {tab.label}
              <span className="tab-badge">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="tabs-info-text">
          <Info size={14} className="text-primary" />
          <span>Showing {filteredPasses.length} gate pass entries</span>
        </div>
      </div>

      {/* ─── Roster List Layout Section ─── */}
      <div>
        {filteredPasses.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '4.5rem 2rem', 
            color: 'var(--on-surface-variant)', 
            background: 'var(--surface-card)', 
            borderRadius: 'var(--radius-lg)',
            border: '1px dashed var(--outline-variant)'
          }}>
            <Compass size={40} style={{ color: 'var(--outline)', margin: '0 auto 1rem' }} />
            <p style={{ fontWeight: 800, color: 'var(--on-surface)', fontSize: '1rem' }}>No Gate Passes Found</p>
            <p style={{ fontSize: '0.825rem', marginTop: '0.25rem' }}>Try modifying your filters or search terms.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="desktop-only table-container">
              <table className="premium-table">
                <thead>
                  <tr>
                    <th>Student Details</th>
                    <th>Category</th>
                    <th>Outing Reason</th>
                    <th>Timeline & Duration</th>
                    <th>Status</th>
                    <th>Authorized By</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPasses.map((p) => {
                    return (
                      <tr key={p.id}>
                        {/* Student Column */}
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div 
                              className="student-avatar"
                              style={{ background: getAvatarBgColor(p.studentName) }}
                            >
                              {p.studentName.charAt(0).toUpperCase()}
                            </div>
                            <div className="student-name-block">
                              <span className="student-name">{p.studentName}</span>
                              <span className="student-meta">ID: {p.studentId} • {p.phone}</span>
                            </div>
                          </div>
                        </td>

                        {/* Category Column */}
                        <td>
                          <span className={`category-badge ${p.type === 'night-out' ? 'night-out' : 'outing'}`}>
                            {p.type === 'night-out' ? '🌃 Night Out' : '☀️ Day Outing'}
                          </span>
                        </td>

                        {/* Reason Column */}
                        <td>
                          <div className="reason-cell" title={p.reason}>
                            {p.reason}
                          </div>
                        </td>

                        {/* Timeline Column */}
                        <td>
                          <div className="timeline-block">
                            <div className="timeline-range">
                              <span>{new Date(p.leaveTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                              <ArrowRight size={11} className="text-primary" />
                              <span>{new Date(p.returnTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <span className="timeline-duration">Duration: {p.duration}</span>
                          </div>
                        </td>

                        {/* Status Column */}
                        <td>
                          <span className={`status-badge ${p.status}`}>
                            {p.status === 'pending' && 'Pending'}
                            {p.status === 'approved' && 'Approved'}
                            {p.status === 'rejected' && 'Rejected'}
                            {p.status === 'completed' && 'Completed'}
                          </span>
                        </td>

                        {/* Authorized By Column */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span className="auth-author">{p.approvedBy}</span>
                            {p.adminNote && (
                              <span className="auth-note" title={p.adminNote}>
                                "{p.adminNote}"
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Action buttons Column */}
                        <td>
                          <div className="action-btn-group">
                            {p.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleOpenDecisionModal(p, 'rejected')}
                                  className="action-btn reject"
                                >
                                  <XCircle size={12} /> Reject
                                </button>
                                <button
                                  onClick={() => handleOpenDecisionModal(p, 'approved')}
                                  className="action-btn approve"
                                >
                                  <CheckCircle size={12} /> Approve
                                </button>
                              </>
                            )}

                            {p.status === 'approved' && (
                              <button
                                onClick={() => handleOpenDecisionModal(p, 'completed')}
                                className="action-btn return"
                              >
                                <CheckSquare size={12} /> Mark Returned
                              </button>
                            )}

                            {(p.status === 'completed' || p.status === 'rejected') && (
                              <span className="logged-label">Logged</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards stack view */}
            <div className="mobile-card-list">
              {filteredPasses.map((p) => {
                return (
                  <div key={p.id} className="mobile-gate-card">
                    {/* Header */}
                    <div className="mobile-card-header">
                      <span className={`category-badge ${p.type === 'night-out' ? 'night-out' : 'outing'}`}>
                        {p.type === 'night-out' ? '🌃 Night Out' : '☀️ Day Outing'}
                      </span>
                      <span className={`status-badge ${p.status}`}>
                        {p.status}
                      </span>
                    </div>

                    {/* Student Info */}
                    <div className="mobile-card-details-row">
                      <div 
                        className="student-avatar"
                        style={{ background: getAvatarBgColor(p.studentName) }}
                      >
                        {p.studentName.charAt(0).toUpperCase()}
                      </div>
                      <div className="student-name-block">
                        <span className="student-name">{p.studentName}</span>
                        <span className="student-meta">ID: {p.studentId} • {p.phone}</span>
                      </div>
                    </div>

                    {/* Reason */}
                    <div className="mobile-card-info-box">
                      <strong>Reason:</strong> "{p.reason}"
                    </div>

                    {/* Timestamps */}
                    <div className="mobile-dates-grid">
                      <span className="mobile-dates-label">Leave:</span>
                      <span className="mobile-dates-value">
                        {new Date(p.leaveTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                      
                      <span className="mobile-dates-label">Return:</span>
                      <span className="mobile-dates-value">
                        {new Date(p.returnTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                      
                      <span className="mobile-dates-label">Duration:</span>
                      <span className="mobile-dates-value text-primary">
                        {p.duration}
                      </span>
                    </div>

                    {/* Remarks/Approvals */}
                    {(p.adminNote || p.status !== 'pending') && (
                      <div style={{ 
                        borderTop: '1px solid var(--surface-container)', 
                        paddingTop: '0.65rem', 
                        fontSize: '0.75rem', 
                        color: 'var(--on-surface-variant)'
                      }}>
                        <strong>Authorizer:</strong> {p.approvedBy} {p.adminNote ? `• "${p.adminNote}"` : ''}
                      </div>
                    )}

                    {/* Actions */}
                    {p.status === 'pending' && (
                      <div className="mobile-actions-row">
                        <button
                          onClick={() => handleOpenDecisionModal(p, 'rejected')}
                          className="action-btn reject mobile-btn-full"
                        >
                          <XCircle size={12} /> Reject
                        </button>
                        <button
                          onClick={() => handleOpenDecisionModal(p, 'approved')}
                          className="action-btn approve mobile-btn-full"
                        >
                          <CheckCircle size={12} /> Approve
                        </button>
                      </div>
                    )}

                    {p.status === 'approved' && (
                      <button
                        onClick={() => handleOpenDecisionModal(p, 'completed')}
                        className="action-btn return mobile-btn-full"
                      >
                        <CheckSquare size={12} /> Mark Returned
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ─── Bottom Guidelines Section Card ─── */}
      <div className="guideline-card">
        <div className="guideline-layout">
          <div className="guideline-illustration">
            <ShieldCheck size={90} strokeWidth={1} />
          </div>
          
          <div className="guideline-content">
            <h3 className="guideline-title">
              <FileText size={18} className="text-primary" />
              Digital Gate Pass System Guidelines
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--on-surface-variant)', margin: 0 }}>
              Ensure compliance and resident security by enforcing the digital check-out and check-in audit registry policy:
            </p>
            <ul className="guideline-list">
              <li className="guideline-item">
                <Check size={14} />
                <span><strong>Curfew enforcement:</strong> Night Out passes require warden verification before 08:00 PM.</span>
              </li>
              <li className="guideline-item">
                <Check size={14} />
                <span><strong>Emergency contacts:</strong> Ensure all resident emergency contact phone numbers are active.</span>
              </li>
              <li className="guideline-item">
                <Check size={14} />
                <span><strong>Parental approval:</strong> Verifying local wardens or parental phone confirmation is advised for long outings.</span>
              </li>
              <li className="guideline-item">
                <Check size={14} />
                <span><strong>Automatic logs:</strong> Return curfew completion timestamps are archived automatically upon check-in logs.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ─── Remarks & Approval Modal Overlay ─── */}
      {selectedPass && (
        <div className="modal-overlay">
          <div className="modal-card">
            
            <div className="modal-header">
              <div className="modal-title-wrapper">
                <h3 className="modal-title">Confirm Verification Status</h3>
                <span className="modal-subtitle">Updating record for {selectedPass.studentName}</span>
              </div>
              <button onClick={() => setSelectedPass(null)} className="modal-close-btn">&times;</button>
            </div>

            <div className="modal-body">
              <div className="modal-reason-preview">
                <span className="modal-preview-label">Outing Reason</span>
                <span className="modal-preview-text">"{selectedPass.reason}"</span>
              </div>

              <div className="modal-form-group">
                <label className="modal-label">Verification Remarks / Warden Notes</label>
                <textarea
                  placeholder="e.g. Verified with parent / Checked out / Returned in time..."
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  className="modal-textarea"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button 
                type="button" 
                onClick={() => setSelectedPass(null)} 
                disabled={isSubmitting}
                className="modal-btn-cancel"
              >
                Cancel
              </button>
              
              <button
                onClick={handleConfirmDecision}
                disabled={isSubmitting}
                className={`modal-btn-confirm ${decisionType === 'approved' ? 'approve' : decisionType === 'rejected' ? 'reject' : 'complete'}`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={13} className="animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    {decisionType === 'approved' && <Check size={13} />}
                    {decisionType === 'rejected' && <XCircle size={13} />}
                    {decisionType === 'completed' && <CheckSquare size={13} />}
                    {decisionType === 'approved' ? 'Approve Leave' : decisionType === 'rejected' ? 'Reject Leave' : 'Confirm Return'}
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─── Issue New Pass Modal Overlay ─── */}
      {showNewModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            
            <div className="modal-header">
              <div className="modal-title-wrapper">
                <h3 className="modal-title">Issue Digital Gate Pass</h3>
                <span className="modal-subtitle">Register checkouts on behalf of residents</span>
              </div>
              <button onClick={() => setShowNewModal(false)} className="modal-close-btn">&times;</button>
            </div>

            <form onSubmit={handleCreatePass}>
              <div className="modal-body">
                
                {/* Select student */}
                <div className="modal-form-group">
                  <label className="modal-label">Select Resident Student</label>
                  <select
                    value={newStudentId}
                    onChange={(e) => setNewStudentId(e.target.value)}
                    className="filter-select"
                    style={{ background: 'var(--surface-low)' }}
                  >
                    {studentsList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.studentId})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category select */}
                <div className="modal-form-group">
                  <label className="modal-label">Outing Category</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="filter-select"
                    style={{ background: 'var(--surface-low)' }}
                  >
                    <option value="outing">Day Outing (Return same day)</option>
                    <option value="night-out">Night Out (Staying overnight)</option>
                  </select>
                </div>

                {/* Stated reason */}
                <div className="modal-form-group">
                  <label className="modal-label">Stated Reason for Checkout</label>
                  <input
                    type="text"
                    placeholder="e.g. Going home / Shopping curfews..."
                    value={newReason}
                    onChange={(e) => setNewReason(e.target.value)}
                    required
                    className="modal-input"
                  />
                </div>

                {/* Departure Time */}
                <div className="modal-form-group">
                  <label className="modal-label">Departure Timestamp</label>
                  <input
                    type="datetime-local"
                    value={newLeaveTime}
                    onChange={(e) => setNewLeaveTime(e.target.value)}
                    required
                    className="modal-input"
                  />
                </div>

                {/* Expected Return Time */}
                <div className="modal-form-group">
                  <label className="modal-label">Expected Return Timestamp</label>
                  <input
                    type="datetime-local"
                    value={newReturnTime}
                    onChange={(e) => setNewReturnTime(e.target.value)}
                    required
                    className="modal-input"
                  />
                </div>

                {/* Initial Status */}
                <div className="modal-form-group">
                  <label className="modal-label">Default Status</label>
                  <div className="radio-options-row">
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="initialStatus"
                        value="approved"
                        checked={newInitialStatus === 'approved'}
                        onChange={() => setNewInitialStatus('approved')}
                        className="radio-input"
                      />
                      Approve Instantly
                    </label>
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="initialStatus"
                        value="pending"
                        checked={newInitialStatus === 'pending'}
                        onChange={() => setNewInitialStatus('pending')}
                        className="radio-input"
                      />
                      Awaiting Action
                    </label>
                  </div>
                </div>

              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  onClick={() => setShowNewModal(false)} 
                  disabled={isCreating}
                  className="modal-btn-cancel"
                >
                  Cancel
                </button>
                
                <button
                  type="submit"
                  disabled={isCreating}
                  className="modal-btn-confirm complete"
                >
                  {isCreating ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Issuing...
                    </>
                  ) : (
                    <>
                      <ArrowUpRight size={13} /> Issue Pass
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
