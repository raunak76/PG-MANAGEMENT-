'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Utensils, Coffee, Sun, Moon, Edit2, Check, X, AlertCircle } from 'lucide-react';

interface DaySchedule {
  id?: string;
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  breakfast: string;
  lunch: string;
  dinner: string;
}

interface MessManagerProps {
  initialSchedule: DaySchedule[];
}

const dayColors: Record<string, string> = {
  monday: '#0060ad', tuesday: '#635983', wednesday: '#1a7f4e',
  thursday: '#b45309', friday: '#a83836', saturday: '#00796b', sunday: '#7c3aed',
};

const dayLabels: Record<string, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu',
  friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};

const DAYS: ('monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday')[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'
];

export default function MessManager({ initialSchedule }: MessManagerProps) {
  const [scheduleList, setScheduleList] = useState<DaySchedule[]>(initialSchedule);
  const [editingDay, setEditingDay] = useState<'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday' | null>(null);

  // Form temporary fields
  const [breakfastInput, setBreakfastInput] = useState('');
  const [lunchInput, setLunchInput] = useState('');
  const [dinnerInput, setDinnerInput] = useState('');

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  const getDaySchedule = (day: string) => {
    return scheduleList.find(s => s.day === day) || { day: day as any, breakfast: '', lunch: '', dinner: '' };
  };

  function startEditing(day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday') {
    const current = getDaySchedule(day);
    setEditingDay(day);
    setBreakfastInput(current.breakfast);
    setLunchInput(current.lunch);
    setDinnerInput(current.dinner);
    setFeedback(null);
  }

  function cancelEditing() {
    setEditingDay(null);
    setFeedback(null);
  }

  async function handleSave(day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday') {
    setLoading(true);
    setFeedback(null);

    const payload = {
      day,
      breakfast: breakfastInput.trim(),
      lunch: lunchInput.trim(),
      dinner: dinnerInput.trim(),
    };

    try {
      const res = await fetch('/api/admin/mess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        setFeedback({ text: data.message || 'Mess schedule updated successfully!', type: 'success' });
        
        // Update local list
        const updatedList = [...scheduleList];
        const idx = updatedList.findIndex(s => s.day === day);
        if (idx > -1) {
          updatedList[idx] = data.schedule;
        } else {
          updatedList.push(data.schedule);
        }
        setScheduleList(updatedList);
        setEditingDay(null);
      } else {
        setFeedback({ text: data.error || 'Failed to save mess details', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setFeedback({ text: 'Network error. Please try again.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Feedback Banner */}
      {feedback && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          padding: '0.875rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.9rem',
          fontWeight: 600,
          background: feedback.type === 'success' ? '#d1fae5' : '#fee2e2',
          color: feedback.type === 'success' ? '#1a7f4e' : '#a83836',
          border: `1px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          animation: 'fadeIn 300ms ease'
        }}>
          {feedback.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
          <button 
            onClick={() => setFeedback(null)} 
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 'bold' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Weekly Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
        {DAYS.map((day) => {
          const isToday = day === today;
          const schedule = getDaySchedule(day);
          const isEditing = editingDay === day;

          return (
            <Card 
              key={day} 
              style={{ 
                border: isToday ? '2px solid #0060ad' : undefined, 
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: '340px',
                transition: 'all 200ms ease',
                boxShadow: isEditing ? '0 10px 25px -5px rgba(0, 96, 173, 0.15)' : 'var(--shadow-card)'
              }}
            >
              {isToday && (
                <div style={{ 
                  position: 'absolute', 
                  top: '-10px', 
                  right: '1rem', 
                  background: 'linear-gradient(135deg, #0060ad, #68abff)', 
                  color: 'white', 
                  fontSize: '0.7rem', 
                  fontWeight: 800, 
                  padding: '0.2rem 0.6rem', 
                  borderRadius: '9999px', 
                  letterSpacing: '0.05em', 
                  textTransform: 'uppercase' 
                }}>
                  Today
                </div>
              )}

              {/* Card Title Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                  <div style={{ 
                    width: 36, 
                    height: 36, 
                    borderRadius: '0.75rem', 
                    background: `${dayColors[day]}18`, 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    color: dayColors[day], 
                    fontWeight: 800, 
                    fontSize: '0.75rem', 
                    textTransform: 'uppercase' 
                  }}>
                    {dayLabels[day]}
                  </div>
                  <h3 style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--on-surface)', textTransform: 'capitalize' }}>
                    {day}
                  </h3>
                </div>

                {!isEditing && (
                  <Button
                    variant="outline"
                    onClick={() => startEditing(day)}
                    style={{ 
                      padding: '0.4rem 0.75rem', 
                      fontSize: '0.8rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.3rem',
                      fontWeight: 600
                    }}
                  >
                    <Edit2 size={12} />
                    Edit
                  </Button>
                )}
              </div>

              {/* Meals List / Forms */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
                
                {/* BREAKFAST */}
                <div style={{ 
                  padding: '0.75rem', 
                  background: 'var(--surface-low)', 
                  borderRadius: '0.75rem',
                  border: isEditing ? '1px solid rgba(0, 96, 173, 0.15)' : 'none'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                    <span style={{ color: 'var(--primary)' }}><Coffee size={15} /></span>
                    <p style={{ fontWeight: 800, fontSize: '0.75rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Breakfast
                    </p>
                    <span style={{ fontSize: '0.65rem', color: 'var(--outline)', marginLeft: 'auto' }}>8:00 AM - 9:30 AM</span>
                  </div>

                  {isEditing ? (
                    <input
                      type="text"
                      className="form-input"
                      value={breakfastInput}
                      onChange={(e) => setBreakfastInput(e.target.value)}
                      placeholder="e.g. Idli, Sambhar, Tea, Milk"
                      style={{ fontSize: '0.85rem', padding: '0.4rem 0.6rem', background: 'white' }}
                    />
                  ) : (
                    <p style={{ fontSize: '0.875rem', color: 'var(--on-surface)', fontWeight: 500 }}>
                      {schedule.breakfast || <span style={{ color: 'var(--outline)', fontStyle: 'italic', fontSize: '0.8rem' }}>Not set</span>}
                    </p>
                  )}
                </div>

                {/* LUNCH */}
                <div style={{ 
                  padding: '0.75rem', 
                  background: 'var(--surface-low)', 
                  borderRadius: '0.75rem',
                  border: isEditing ? '1px solid rgba(0, 96, 173, 0.15)' : 'none'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                    <span style={{ color: '#b45309' }}><Sun size={15} /></span>
                    <p style={{ fontWeight: 800, fontSize: '0.75rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Lunch
                    </p>
                    <span style={{ fontSize: '0.65rem', color: 'var(--outline)', marginLeft: 'auto' }}>12:30 PM - 2:00 PM</span>
                  </div>

                  {isEditing ? (
                    <input
                      type="text"
                      className="form-input"
                      value={lunchInput}
                      onChange={(e) => setLunchInput(e.target.value)}
                      placeholder="e.g. Rice, Dal Tadka, Roti, Aloo Jeera"
                      style={{ fontSize: '0.85rem', padding: '0.4rem 0.6rem', background: 'white' }}
                    />
                  ) : (
                    <p style={{ fontSize: '0.875rem', color: 'var(--on-surface)', fontWeight: 500 }}>
                      {schedule.lunch || <span style={{ color: 'var(--outline)', fontStyle: 'italic', fontSize: '0.8rem' }}>Not set</span>}
                    </p>
                  )}
                </div>

                {/* DINNER */}
                <div style={{ 
                  padding: '0.75rem', 
                  background: 'var(--surface-low)', 
                  borderRadius: '0.75rem',
                  border: isEditing ? '1px solid rgba(0, 96, 173, 0.15)' : 'none'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                    <span style={{ color: '#7c3aed' }}><Moon size={15} /></span>
                    <p style={{ fontWeight: 800, fontSize: '0.75rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Dinner
                    </p>
                    <span style={{ fontSize: '0.65rem', color: 'var(--outline)', marginLeft: 'auto' }}>8:00 PM - 9:30 PM</span>
                  </div>

                  {isEditing ? (
                    <input
                      type="text"
                      className="form-input"
                      value={dinnerInput}
                      onChange={(e) => setDinnerInput(e.target.value)}
                      placeholder="e.g. Paneer Butter Masala, Butter Naan, Sweet"
                      style={{ fontSize: '0.85rem', padding: '0.4rem 0.6rem', background: 'white' }}
                    />
                  ) : (
                    <p style={{ fontSize: '0.875rem', color: 'var(--on-surface)', fontWeight: 500 }}>
                      {schedule.dinner || <span style={{ color: 'var(--outline)', fontStyle: 'italic', fontSize: '0.8rem' }}>Not set</span>}
                    </p>
                  )}
                </div>

              </div>

              {/* Editing Footer Action buttons */}
              {isEditing && (
                <div style={{ 
                  display: 'flex', 
                  gap: '0.5rem', 
                  marginTop: '1.25rem', 
                  paddingTop: '0.75rem', 
                  borderTop: '1px solid var(--surface-low)' 
                }}>
                  <Button
                    variant="outline"
                    onClick={cancelEditing}
                    disabled={loading}
                    style={{ flex: 1, padding: '0.4rem', fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.2rem' }}
                  >
                    <X size={14} />
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleSave(day)}
                    loading={loading}
                    disabled={loading}
                    style={{ 
                      flex: 1, 
                      padding: '0.4rem', 
                      fontSize: '0.8rem', 
                      fontWeight: 700, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      gap: '0.2rem',
                      background: 'linear-gradient(135deg, var(--primary-light), var(--primary))',
                      border: 'none'
                    }}
                  >
                    <Check size={14} />
                    Save
                  </Button>
                </div>
              )}

            </Card>
          );
        })}
      </div>
    </div>
  );
}
