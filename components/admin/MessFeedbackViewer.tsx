'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Star, MessageSquare, Utensils, Search, Calendar } from 'lucide-react';

interface Feedback {
  id: string;
  mealType: string;
  rating: number;
  feedbackText: string | null;
  createdAt: string;
  student: {
    name: string;
    room: {
      roomNumber: string;
    } | null;
  };
}

interface MessFeedbackViewerProps {
  feedbacks: Feedback[];
}

export default function MessFeedbackViewer({ feedbacks }: MessFeedbackViewerProps) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Calculations
  const breakfastFeedbacks = feedbacks.filter(f => f.mealType === 'breakfast');
  const lunchFeedbacks = feedbacks.filter(f => f.mealType === 'lunch');
  const dinnerFeedbacks = feedbacks.filter(f => f.mealType === 'dinner');

  const getAvgRating = (list: Feedback[]) => {
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, curr) => acc + curr.rating, 0);
    return Number((sum / list.length).toFixed(1));
  };

  const avgBreakfast = getAvgRating(breakfastFeedbacks);
  const avgLunch = getAvgRating(lunchFeedbacks);
  const avgDinner = getAvgRating(dinnerFeedbacks);
  const avgOverall = getAvgRating(feedbacks);

  // Filtered feedbacks
  const filteredFeedbacks = feedbacks.filter(f => {
    const matchesFilter = filter === 'all' || f.mealType === filter;
    const matchesSearch = !search || 
      f.student?.name.toLowerCase().includes(search.toLowerCase()) ||
      (f.feedbackText && f.feedbackText.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const renderStars = (rating: number) => {
    return (
      <div style={{ display: 'flex', gap: '0.1rem', color: '#eab308' }}>
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            size={14}
            fill={s <= rating ? '#eab308' : 'transparent'}
            style={{ opacity: s <= rating ? 1 : 0.25 }}
          />
        ))}
      </div>
    );
  };

  return (
    <div style={{ marginTop: '2.5rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Utensils size={22} style={{ color: 'var(--primary)' }} /> Student Mess Feedback & Ratings
        </h2>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
          Monitor meal quality ratings and student feedback comments.
        </p>
      </div>

      {/* Ratings Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <Card style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Overall Score</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '2.25rem', fontWeight: 900, color: 'var(--on-surface)' }}>{avgOverall || 'N/A'}</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)' }}>/ 5.0</span>
          </div>
          {renderStars(Math.round(avgOverall))}
          <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Based on {feedbacks.length} reviews</span>
        </Card>

        <Card style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>🍳 Breakfast Rating</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '2.25rem', fontWeight: 900, color: '#f59e0b' }}>{avgBreakfast || 'N/A'}</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)' }}>/ 5.0</span>
          </div>
          {renderStars(Math.round(avgBreakfast))}
          <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>{breakfastFeedbacks.length} breakfast ratings</span>
        </Card>

        <Card style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>🍲 Lunch Rating</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '2.25rem', fontWeight: 900, color: '#10b981' }}>{avgLunch || 'N/A'}</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)' }}>/ 5.0</span>
          </div>
          {renderStars(Math.round(avgLunch))}
          <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>{lunchFeedbacks.length} lunch ratings</span>
        </Card>

        <Card style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>🍛 Dinner Rating</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '2.25rem', fontWeight: 900, color: '#6366f1' }}>{avgDinner || 'N/A'}</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)' }}>/ 5.0</span>
          </div>
          {renderStars(Math.round(avgDinner))}
          <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>{dinnerFeedbacks.length} dinner ratings</span>
        </Card>
      </div>

      {/* Filter and Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: '340px' }}>
          <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--outline)' }} />
          <input
            className="form-input"
            placeholder="Search by student or review..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.2rem', background: 'white' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          {['all', 'breakfast', 'lunch', 'dinner'].map((type) => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              style={{
                padding: '0.4rem 0.8rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                borderRadius: '0.5rem',
                border: filter === type ? '1px solid var(--primary)' : '1px solid var(--surface-low)',
                background: filter === type ? 'rgba(0,96,173,0.06)' : 'white',
                color: filter === type ? 'var(--primary)' : 'var(--on-surface-variant)',
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback List */}
      <Card>
        {filteredFeedbacks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--on-surface-variant)' }}>
            <MessageSquare size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
            <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>No feedback entries found</p>
            <p style={{ fontSize: '0.8rem', marginTop: '0.2rem' }}>Dine-in ratings and comments from students will appear here.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredFeedbacks.map((f) => (
              <div 
                key={f.id} 
                style={{ 
                  display: 'flex', 
                  gap: '1rem', 
                  padding: '1rem', 
                  background: 'var(--surface-low)', 
                  borderRadius: '0.75rem', 
                  border: '1px solid var(--surface-container)' 
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', minWidth: '80px' }}>
                  <span style={{
                    padding: '0.2rem 0.5rem',
                    borderRadius: '0.375rem',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    backgroundColor: f.mealType === 'breakfast' ? '#fef3c7' : (f.mealType === 'lunch' ? '#d1fae5' : '#ede9fe'),
                    color: f.mealType === 'breakfast' ? '#b45309' : (f.mealType === 'lunch' ? '#065f46' : '#5b21b6')
                  }}>
                    {f.mealType}
                  </span>
                  {renderStars(f.rating)}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>{f.student?.name || 'Anonymous Student'}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>
                        🏠 {f.student?.room?.roomNumber ? `Room ${f.student.room.roomNumber}` : 'No Room Assigned'}
                      </p>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Calendar size={12} /> {formatDate(f.createdAt)}
                    </span>
                  </div>

                  {f.feedbackText ? (
                    <p style={{ fontSize: '0.85rem', color: 'var(--on-surface)', marginTop: '0.5rem', lineHeight: '1.4' }}>
                      "{f.feedbackText}"
                    </p>
                  ) : (
                    <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', fontStyle: 'italic', marginTop: '0.5rem' }}>
                      No comment provided.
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
