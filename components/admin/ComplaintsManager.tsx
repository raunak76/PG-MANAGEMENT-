'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { MessageSquare, AlertCircle, Clock, CheckCircle2, Check, ArrowRight } from 'lucide-react';
import { timeAgo, formatDateTime } from '@/lib/utils';
import { toast } from 'sonner';

interface StudentWithRoom {
  id: string;
  name: string;
  email: string | null;
  room: {
    roomNumber: string;
  } | null;
}

interface Complaint {
  id: string;
  studentId: string;
  title: string;
  description: string;
  category: 'maintenance' | 'food' | 'security' | 'other';
  status: 'open' | 'in_progress' | 'resolved';
  priority: 'low' | 'medium' | 'high';
  adminResponse: string | null;
  resolvedAt: string | Date | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  student: StudentWithRoom | null;
}

interface ComplaintsManagerProps {
  initialComplaints: Complaint[];
}

export default function ComplaintsManager({ initialComplaints }: ComplaintsManagerProps) {
  const [complaints, setComplaints] = useState<Complaint[]>(initialComplaints);
  const [activeTab, setActiveTab] = useState<'active' | 'resolved' | 'all'>('active');
  const [adminComments, setAdminComments] = useState<Record<string, string>>({});
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

  // Filter complaints based on the selected tab
  const filteredComplaints = complaints.filter((c) => {
    if (activeTab === 'active') return c.status === 'open' || c.status === 'in_progress';
    if (activeTab === 'resolved') return c.status === 'resolved';
    return true; // 'all'
  });

  const openCount = complaints.filter((c) => c.status === 'open').length;
  const inProgressCount = complaints.filter((c) => c.status === 'in_progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;

  const handleResolve = async (id: string) => {
    setLoadingStates((prev) => ({ ...prev, [id]: true }));
    const comment = adminComments[id]?.trim() || '';

    try {
      const response = await fetch('/api/admin/complaints', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status: 'resolved',
          adminResponse: comment || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to resolve complaint');
      }

      const data = await response.json();
      const updatedComplaint = data.complaint;

      // Update state locally so UI shifts without a refresh
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: 'resolved',
                adminResponse: comment || null,
                resolvedAt: new Date(),
                updatedAt: new Date(),
              }
            : c
        )
      );

      toast.success('Complaint resolved successfully!');
      // Clear comments box for this complaint
      setAdminComments((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    } catch (error) {
      console.error(error);
      toast.error('Could not resolve complaint. Please try again.');
    } finally {
      setLoadingStates((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <div>
      {/* Tab Filter Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--surface-low)', padding: '0.25rem', borderRadius: 'var(--radius-lg)' }}>
          {[
            { id: 'active', label: 'Active', count: openCount + inProgressCount },
            { id: 'resolved', label: 'Resolved', count: resolvedCount },
            { id: 'all', label: 'All', count: complaints.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                padding: '0.5rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: activeTab === tab.id ? 'var(--surface-card)' : 'transparent',
                color: activeTab === tab.id ? 'var(--primary)' : 'var(--on-surface-variant)',
                fontWeight: activeTab === tab.id ? 800 : 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                boxShadow: activeTab === tab.id ? '0 2px 8px rgba(0,96,173,0.08)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 200ms ease',
              }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.4rem',
                  background: activeTab === tab.id ? 'rgba(0, 96, 173, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                  color: activeTab === tab.id ? 'var(--primary)' : 'var(--on-surface-variant)',
                  borderRadius: '999px',
                }}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Quick Stats Badges */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {[
            { label: 'Open', count: openCount, icon: <AlertCircle size={14} />, color: '#0060ad', bg: '#dbeafe' },
            { label: 'In Progress', count: inProgressCount, icon: <Clock size={14} />, color: '#b45309', bg: '#fef3c7' },
            { label: 'Resolved', count: resolvedCount, icon: <CheckCircle2 size={14} />, color: '#1a7f4e', bg: '#d1fae5' },
          ].map(({ label, count, icon, color, bg }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.875rem', borderRadius: '9999px', background: bg, color, fontSize: '0.8rem', fontWeight: 700 }}>
              {icon}
              <span>{count} {label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Complaints List Container */}
      {filteredComplaints.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: '5rem 2rem' }}>
            <MessageSquare size={48} style={{ color: 'var(--outline-variant)', margin: '0 auto 1.25rem' }} />
            <p style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--on-surface)', marginBottom: '0.5rem' }}>No complaints found</p>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem' }}>
              {activeTab === 'active'
                ? "Perfect! There are no outstanding active complaints to address."
                : activeTab === 'resolved'
                ? "There are no complaints under the resolved section."
                : "No complaints have been submitted yet."}
            </p>
          </div>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {filteredComplaints.map((c) => {
            const isLoading = loadingStates[c.id] || false;
            return (
              <Card key={c.id}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem', flexWrap: 'wrap' }}>
                  <Avatar name={c.student?.name ?? 'Unknown'} size="md" />
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Header: Title, Badges */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                      <div>
                        <p style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--on-surface)', marginBottom: '0.15rem', letterSpacing: '-0.015em' }}>
                          {c.title}
                        </p>
                        
                        {/* Student Name & Room badge */}
                        <p style={{ 
                          fontSize: '0.8rem', 
                          color: 'var(--on-surface-variant)', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '0.4rem', 
                          flexWrap: 'wrap',
                          marginTop: '0.2rem'
                        }}>
                          by <strong>{c.student?.name ?? 'Unknown Student'}</strong>
                          <span style={{ color: 'var(--outline-variant, #ccc)' }}>•</span>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '9999px',
                            background: 'linear-gradient(135deg, rgba(0, 96, 173, 0.08), rgba(104, 171, 255, 0.08))',
                            border: '1px solid rgba(0, 96, 173, 0.15)',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: '#0060ad',
                          }}>
                            <span>🏠</span> {c.student?.room?.roomNumber ? `Room ${c.student.room.roomNumber}` : 'No Room Assigned'}
                          </span>
                          <span style={{ color: 'var(--outline-variant, #ccc)' }}>•</span>
                          <span>{timeAgo(c.createdAt)}</span>
                          <span style={{ color: 'var(--outline-variant, #ccc)' }}>•</span>
                          <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{c.category}</span>
                        </p>
                      </div>

                      {/* Right Badges */}
                      <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0, alignItems: 'center' }}>
                        <Badge variant={c.priority as any}>{c.priority}</Badge>
                        <Badge variant={c.status as any}>
                          {c.status === 'resolved' ? '✔ Resolved' : c.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>

                    {/* Complaint Description */}
                    <p style={{ fontSize: '0.9rem', color: 'var(--on-surface-variant)', lineHeight: 1.65, marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>
                      {c.description}
                    </p>

                    {/* Resolved timestamp (if resolved) */}
                    {c.status === 'resolved' && c.resolvedAt && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.75rem' }}>
                        <Check size={14} /> Resolved on {formatDateTime(c.resolvedAt)}
                      </div>
                    )}

                    {/* Render existing admin response (if resolved and has comments) */}
                    {c.status === 'resolved' && c.adminResponse && (
                      <div style={{ background: '#f0fdf4', borderRadius: '0.75rem', padding: '0.875rem 1.25rem', borderLeft: '4px solid var(--success)', marginTop: '0.5rem', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.01)' }}>
                        <p style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--success)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                          ✔ Resolution Comments
                        </p>
                        <p style={{ fontSize: '0.875rem', color: '#1a5235', lineHeight: 1.6 }}>{c.adminResponse}</p>
                      </div>
                    )}

                    {/* Resolution Workflow (only for open or in_progress complaints) */}
                    {c.status !== 'resolved' && (
                      <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px dashed var(--outline-variant)' }}>
                        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                          📝 Resolution Details
                        </p>
                        
                        {/* Optional admin comments textbox */}
                        <textarea
                          placeholder="Optional: Type a response note (e.g. Electrician visited and repaired the fan. Residents verified.)..."
                          style={{
                            width: '100%',
                            minHeight: '72px',
                            padding: '0.6rem 0.875rem',
                            border: '1px solid var(--outline-variant)',
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--surface-low)',
                            fontSize: '0.875rem',
                            fontFamily: 'inherit',
                            resize: 'vertical',
                            color: 'var(--on-surface)',
                            outline: 'none',
                            transition: 'border-color 0.2s ease',
                          }}
                          value={adminComments[c.id] || ''}
                          onChange={(e) => setAdminComments({ ...adminComments, [c.id]: e.target.value })}
                          disabled={isLoading}
                        />

                        {/* Actions Row */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                          <button
                            onClick={() => handleResolve(c.id)}
                            disabled={isLoading}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              padding: '0.6rem 1.25rem',
                              borderRadius: 'var(--radius-lg)',
                              background: isLoading 
                                ? 'var(--outline-variant)' 
                                : 'linear-gradient(135deg, #1a7f4e, #2ecc71)',
                              color: 'white',
                              border: 'none',
                              fontWeight: 700,
                              fontSize: '0.85rem',
                              cursor: isLoading ? 'not-allowed' : 'pointer',
                              boxShadow: isLoading ? 'none' : '0 4px 14px rgba(26,127,78,0.25)',
                              transition: 'all 200ms ease',
                            }}
                            onMouseEnter={(e) => {
                              if (!isLoading) {
                                e.currentTarget.style.transform = 'translateY(-1px)';
                                e.currentTarget.style.boxShadow = '0 6px 20px rgba(26,127,78,0.35)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isLoading) {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 14px rgba(26,127,78,0.25)';
                              }
                            }}
                          >
                            {isLoading ? (
                              <>
                                <span className="animate-pulse" style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: 'white' }}></span>
                                <span>Resolving...</span>
                              </>
                            ) : (
                              <>
                                <Check size={16} />
                                <span>Resolve Complaint</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
