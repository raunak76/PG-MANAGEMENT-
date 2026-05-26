'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Users, Search, Phone, Home, Trash2, Ban, ShieldCheck, X, FileText, Calendar } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { AddStudentModal } from '../../app/admin/students/AddStudentModal';
import { useRouter } from 'next/navigation';

interface StudentRoom {
  id: string;
  roomNumber: string;
  floor: number;
}

interface Student {
  id: string;
  studentId: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: 'active' | 'inactive' | 'removed';
  joinedAt: string | Date;
  roomId: string | null;
  room: StudentRoom | null;
  removalReason: string | null;
  removedAt: string | Date | null;
  avatarUrl: string | null;
}

interface RoomData {
  id: string;
  roomNumber: string;
  floor: number;
  type: string;
  ac: boolean;
  status: string;
  occupantsCount: number;
  capacity: number;
}

interface StudentsListManagerProps {
  initialStudents: Student[];
  rooms: RoomData[];
}

export default function StudentsListManager({ initialStudents, rooms }: StudentsListManagerProps) {
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive' | 'removed'>('active');
  const [modalStudent, setModalStudent] = useState<Student | null>(null);
  const [modalAction, setModalAction] = useState<'deactivate' | 'remove' | null>(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  
  const router = useRouter();

  // Show inline feedback message
  const triggerToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Perform active operations (deactivate, remove, activate)
  const handleAction = async (studentId: string, action: 'deactivate' | 'remove' | 'activate', reasonText?: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/students/${studentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason: reasonText }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to ${action} student`);
      }

      // Update state locally
      setStudents(prev =>
        prev.map(s => {
          if (s.id === studentId) {
            const updatedStatus = action === 'activate' ? 'active' : action === 'deactivate' ? 'inactive' : 'removed';
            return {
              ...s,
              status: updatedStatus,
              roomId: action === 'activate' ? s.roomId : null,
              room: action === 'activate' ? s.room : null,
              removalReason: action === 'activate' ? null : (reasonText || null),
              removedAt: action === 'remove' ? new Date() : null,
            };
          }
          return s;
        })
      );

      triggerToast(data.message || `Student successfully ${action}d!`);
      router.refresh();
    } catch (error: any) {
      console.error(error);
      triggerToast(error.message || 'Operation failed', 'error');
    } finally {
      setLoading(false);
      setModalStudent(null);
      setModalAction(null);
      setReason('');
    }
  };

  // Live filter counts
  const totalCount = students.length;
  const activeCount = students.filter(s => s.status === 'active').length;
  const inactiveCount = students.filter(s => s.status === 'inactive').length;
  const removedCount = students.filter(s => s.status === 'removed').length;

  // Filter students based on search and selected tab
  const filteredStudents = students.filter(s => {
    // 1. Filter by Status Tab
    if (activeFilter !== 'all' && s.status !== activeFilter) return false;

    // 2. Filter by Search Query
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(query) ||
      s.studentId.toLowerCase().includes(query) ||
      (s.email && s.email.toLowerCase().includes(query)) ||
      (s.room && s.room.roomNumber.toLowerCase().includes(query))
    );
  });

  return (
    <div style={{ position: 'relative' }}>
      {/* Toast Alert */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 9999,
          background: toastMessage.type === 'success' ? '#14532d' : '#7f1d1d',
          color: 'white',
          padding: '1rem 1.5rem',
          borderRadius: '0.75rem',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          fontSize: '0.9rem',
          fontWeight: 600,
          border: '1px solid rgba(255,255,255,0.1)',
          animation: 'slideIn 300ms ease-out'
        }}>
          {toastMessage.type === 'success' ? <ShieldCheck size={18} /> : <Ban size={18} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header and Counters Block */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', margin: 0 }}>
            PG Residents Directory
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.35rem', fontSize: '0.9rem' }}>
            Inspect resident dossiers, deactivate access, or vacate rooms securely.
          </p>
        </div>
        <AddStudentModal rooms={rooms} />
      </div>

      {/* Stats Counter Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        {[
          { label: 'Active Students', count: activeCount, type: 'active', color: '#1a7f4e', bg: 'rgba(26,127,78,0.1)' },
          { label: 'Inactive Accounts', count: inactiveCount, type: 'inactive', color: '#b25e00', bg: 'rgba(178,94,0,0.1)' },
          { label: 'Removed Residents', count: removedCount, type: 'removed', color: '#dc2626', bg: 'rgba(220,38,38,0.1)' },
          { label: 'Total Dossiers', count: totalCount, type: 'all', color: 'var(--primary)', bg: 'rgba(0,96,173,0.1)' }
        ].map(item => (
          <div
            key={item.type}
            onClick={() => setActiveFilter(item.type as any)}
            style={{
              padding: '1rem',
              borderRadius: '1rem',
              background: activeFilter === item.type ? item.bg : 'white',
              border: `1px solid ${activeFilter === item.type ? item.color : 'var(--surface-low)'}`,
              cursor: 'pointer',
              transition: 'all 200ms ease',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>{item.label}</p>
            <p style={{ fontSize: '1.75rem', fontWeight: 900, color: item.color, marginTop: '0.25rem' }}>{item.count}</p>
          </div>
        ))}
      </div>

      {/* Filters and Live Search Controls */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1.5rem'
      }}>
        {/* Tab Filters */}
        <div style={{
          display: 'inline-flex',
          background: 'var(--surface-container)',
          padding: '0.25rem',
          borderRadius: '0.75rem',
          border: '1px solid var(--surface-low)'
        }}>
          {[
            { id: 'active', label: 'Active' },
            { id: 'inactive', label: 'Inactive' },
            { id: 'removed', label: 'Removed' },
            { id: 'all', label: 'All Residents' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id as any)}
              style={{
                padding: '0.45rem 1rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                borderRadius: '0.5rem',
                border: 'none',
                background: activeFilter === tab.id ? 'white' : 'transparent',
                color: activeFilter === tab.id ? 'var(--primary)' : 'var(--on-surface-variant)',
                cursor: 'pointer',
                boxShadow: activeFilter === tab.id ? 'var(--shadow-sm)' : 'none',
                transition: 'all 200ms ease'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Live Filter Search */}
        <div style={{ position: 'relative', flex: '1', maxWidth: '380px' }}>
          <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--outline)' }} />
          <input
            className="form-input"
            placeholder="Search by name, ID, or room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '2.5rem', background: 'white' }}
          />
        </div>
      </div>

      {/* Grid rendering filtered dossiers */}
      {filteredStudents.length === 0 ? (
        <Card style={{ padding: '4rem 2rem', textAlign: 'center' }}>
          <Users size={48} style={{ color: 'var(--outline-variant)', margin: '0 auto 1.25rem' }} />
          <p style={{ fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>No Residents Found</p>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem', maxWidth: '340px', margin: '0 auto' }}>
            No records matched your query. Make sure they are correct or toggle your status filters above.
          </p>
        </Card>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
          gap: '1.25rem'
        }}>
          {filteredStudents.map(student => (
            <Card key={student.id} style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              overflow: 'hidden',
              padding: '1.5rem',
              border: student.status === 'removed' ? '1px solid rgba(220,38,38,0.15)' : student.status === 'inactive' ? '1px solid rgba(178,94,0,0.15)' : '1px solid rgba(0,0,0,0.05)'
            }}>
              <div>
                {/* Status Badges Overlay */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Avatar name={student.name} imageUrl={student.avatarUrl} size="md" />
                    <div>
                      <p style={{ fontWeight: 800, color: 'var(--on-surface)', fontSize: '0.95rem' }}>{student.name}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>ID: {student.studentId}</p>
                    </div>
                  </div>
                  <div>
                    {student.status === 'active' && <Badge variant="available">Active Resident</Badge>}
                    {student.status === 'inactive' && <Badge variant="pending" style={{ background: '#fef3c7', color: '#b25e00' }}>Inactive</Badge>}
                    {student.status === 'removed' && <Badge variant="rejected" style={{ background: '#fee2e2', color: '#dc2626' }}>Removed</Badge>}
                  </div>
                </div>

                {/* Details list */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface)' }}>
                    <Home size={14} style={{ color: 'var(--outline)', flexShrink: 0 }} />
                    {student.room ? (
                      <span style={{ fontWeight: 600 }}>Room {student.room.roomNumber} (Floor {student.room.floor})</span>
                    ) : (
                      <span style={{ color: 'var(--outline)', fontStyle: 'italic' }}>No room assigned (Vacated)</span>
                    )}
                  </div>
                  {student.email && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface-variant)' }}>
                      <span style={{ fontWeight: 500, color: 'var(--outline)' }}>@</span>
                      <span>{student.email}</span>
                    </div>
                  )}
                  {student.phone && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface-variant)' }}>
                      <Phone size={14} style={{ color: 'var(--outline)' }} />
                      <span>{student.phone}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface-variant)' }}>
                    <Calendar size={14} style={{ color: 'var(--outline)' }} />
                    <span>Registered: {formatDate(student.joinedAt)}</span>
                  </div>
                </div>

                {/* Deactivation log box if removed or inactive */}
                {(student.status === 'removed' || student.status === 'inactive') && (
                  <div style={{
                    marginTop: '1rem',
                    padding: '0.75rem',
                    borderRadius: '0.5rem',
                    background: student.status === 'removed' ? '#fef2f2' : '#fffbeb',
                    border: `1px solid ${student.status === 'removed' ? '#fee2e2' : '#fef3c7'}`,
                    fontSize: '0.75rem'
                  }}>
                    <p style={{ fontWeight: 700, color: student.status === 'removed' ? '#dc2626' : '#b25e00', marginBottom: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <FileText size={12} /> Account Deactivation Details
                    </p>
                    {student.removedAt && (
                      <p style={{ color: 'var(--on-surface)', marginBottom: '0.2rem' }}>
                        <strong>Timestamp:</strong> {formatDate(student.removedAt)}
                      </p>
                    )}
                    <p style={{ color: 'var(--on-surface)' }}>
                      <strong>Reason:</strong> {student.removalReason || 'No details provided by administrator.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons bar */}
              <div style={{
                marginTop: '1.25rem',
                paddingTop: '1rem',
                borderTop: '1px solid rgba(0,0,0,0.05)',
                display: 'flex',
                gap: '0.5rem',
                justifyContent: 'flex-end'
              }}>
                <button
                  onClick={() => router.push(`/admin/students/${student.id}`)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    borderRadius: '0.5rem',
                    border: '1px solid var(--outline-variant)',
                    background: 'transparent',
                    color: 'var(--on-surface-variant)',
                    cursor: 'pointer'
                  }}
                >
                  View Profile
                </button>

                {student.status === 'active' ? (
                  <>
                    <button
                      onClick={() => {
                        setModalStudent(student);
                        setModalAction('deactivate');
                      }}
                      className="btn-secondary"
                      style={{
                        padding: '0.4rem 0.8rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        borderRadius: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        color: '#b25e00',
                        borderColor: '#fef3c7'
                      }}
                    >
                      <Ban size={12} /> Deactivate
                    </button>
                    <button
                      onClick={() => {
                        setModalStudent(student);
                        setModalAction('remove');
                      }}
                      style={{
                        padding: '0.4rem 0.8rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        borderRadius: '0.5rem',
                        background: '#dc2626',
                        color: 'white',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleAction(student.id, 'activate')}
                    disabled={loading}
                    style={{
                      padding: '0.4rem 0.8rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      borderRadius: '0.5rem',
                      background: '#16a34a',
                      color: 'white',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      cursor: 'pointer'
                    }}
                  >
                    <ShieldCheck size={12} /> Restore & Activate
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Confirmation Overlay Modal */}
      {modalStudent && modalAction && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.4)',
          backdropFilter: 'blur(4px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
          animation: 'fadeIn 200ms ease'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '1.25rem',
            width: '100%',
            maxWidth: '460px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid rgba(0,0,0,0.05)',
            position: 'relative'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#991b1b', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                  <Trash2 size={20} /> Remove Resident Record?
                </h3>
                <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem', marginTop: '0.4rem' }}>
                  Are you sure you want to remove/deactivate <strong>{modalStudent.name}</strong> from PGable PG?
                </p>
              </div>
              <button
                onClick={() => {
                  setModalStudent(null);
                  setModalAction(null);
                  setReason('');
                }}
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'var(--outline)'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Warning block */}
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fee2e2',
              borderRadius: '0.75rem',
              padding: '0.85rem 1rem',
              marginBottom: '1.25rem',
              fontSize: '0.8rem',
              color: '#991b1b',
              lineHeight: 1.4
            }}>
              <strong>Warning:</strong> The student will be instantly vacated from Room {modalStudent.room?.roomNumber || 'N/A'}. 
              Their login access will be blocked immediately, but payments, complaints, and dossier histories will be retained safely.
            </div>

            {/* Textarea */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.5rem' }}>
                Deactivation Reason (Optional)
              </label>
              <textarea
                className="form-input"
                placeholder="Example: Student graduated or left PG permanently..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                style={{ width: '100%', minHeight: '80px', fontSize: '0.85rem', padding: '0.75rem', resize: 'vertical' }}
              />
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={loading}
                onClick={() => {
                  setModalStudent(null);
                  setModalAction(null);
                  setReason('');
                }}
                style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleAction(modalStudent.id, modalAction, reason)}
                style={{
                  padding: '0.5rem 1.25rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderRadius: '0.5rem',
                  background: '#dc2626',
                  color: 'white',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1
                }}
              >
                {loading ? 'Processing...' : modalAction === 'deactivate' ? 'Deactivate Resident' : 'Confirm Safe Removal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
