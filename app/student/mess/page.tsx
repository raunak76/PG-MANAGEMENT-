import { db } from '@/lib/db';
import { Coffee, Sun, Moon } from 'lucide-react';

export const dynamic = 'force-dynamic';

const mealIcons = { breakfast: <Coffee size={16} />, lunch: <Sun size={16} />, dinner: <Moon size={16} /> };
const dayColors: Record<string, string> = {
  monday: '#0060ad', tuesday: '#635983', wednesday: '#1a7f4e',
  thursday: '#b45309', friday: '#a83836', saturday: '#00796b', sunday: '#7c3aed',
};

const dayLabels: Record<string, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu',
  friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export default async function StudentMessPage() {
  const schedule = await db.query.messSchedule.findMany();
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  const getDaySchedule = (day: string) => {
    return schedule.find(s => s.day === day) || { day, breakfast: '', lunch: '', dinner: '' };
  };

  const todayMeals = [
    { meal: 'breakfast', time: '8:00 AM - 9:30 AM', icon: <Coffee size={16} />, color: '#68abff', value: getDaySchedule(today).breakfast },
    { meal: 'lunch', time: '12:30 PM - 2:00 PM', icon: <Sun size={16} />, color: '#f59e0b', value: getDaySchedule(today).lunch },
    { meal: 'dinner', time: '8:00 PM - 9:30 PM', icon: <Moon size={16} />, color: '#a78bfa', value: getDaySchedule(today).dinner },
  ];

  return (
    <div style={{ padding: '2rem', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>Mess Schedule</h1>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>
          Weekly meal menu — Today is <strong style={{ color: 'var(--primary)', textTransform: 'capitalize' }}>{today}</strong>
        </p>
      </div>

      {/* Today's Highlight */}
      <div style={{ background: 'linear-gradient(135deg, #0a1628, #0d2855)', borderRadius: '1.5rem', padding: '1.5rem', marginBottom: '2rem', color: 'white' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#68abff', marginBottom: '1rem' }}>
          Today's Menu
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          {todayMeals.map(({ meal, icon, time, value }) => (
            <div key={meal} style={{ padding: '1rem', background: 'rgba(255,255,255,0.07)', borderRadius: '1rem', backdropFilter: 'blur(4px)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                <span style={{ color: '#68abff' }}>{icon}</span>
                <p style={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{meal}</p>
              </div>
              <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.45)', marginBottom: '0.5rem' }}>{time}</p>
              {value ? (
                <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.85)', lineHeight: 1.5, fontWeight: 500 }}>
                  {value}
                </p>
              ) : (
                <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.35)', fontStyle: 'italic' }}>Not set</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {DAYS.map((day) => {
          const isToday = day === today;
          const scheduleEntry = getDaySchedule(day);

          return (
            <div key={day} style={{ background: 'white', borderRadius: '1.25rem', padding: '1.25rem', boxShadow: isToday ? `0 0 0 2px #0060ad, var(--shadow-elevated)` : 'var(--shadow-card)', border: '1px solid rgba(172,179,183,0.15)', position: 'relative' }}>
              {isToday && (
                <div style={{ position: 'absolute', top: '-10px', right: '1rem', background: 'linear-gradient(135deg, #0060ad, #68abff)', color: 'white', fontSize: '0.7rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: '9999px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                  Today
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1.25rem' }}>
                <div style={{ width: 34, height: 34, borderRadius: '0.625rem', background: `${dayColors[day]}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: dayColors[day], fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase' }}>
                  {dayLabels[day]}
                </div>
                <h3 style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--on-surface)', textTransform: 'capitalize' }}>{day}</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {/* Breakfast */}
                <div style={{ padding: '0.625rem', background: 'var(--surface-low)', borderRadius: '0.625rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--primary)', display: 'flex' }}>{mealIcons.breakfast}</span>
                    <p style={{ fontWeight: 800, fontSize: '0.7rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Breakfast</p>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: scheduleEntry.breakfast ? 'var(--on-surface)' : 'var(--outline)', fontStyle: scheduleEntry.breakfast ? 'normal' : 'italic', fontWeight: 500 }}>
                    {scheduleEntry.breakfast || 'Not set'}
                  </p>
                </div>

                {/* Lunch */}
                <div style={{ padding: '0.625rem', background: 'var(--surface-low)', borderRadius: '0.625rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: '#b45309', display: 'flex' }}>{mealIcons.lunch}</span>
                    <p style={{ fontWeight: 800, fontSize: '0.7rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Lunch</p>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: scheduleEntry.lunch ? 'var(--on-surface)' : 'var(--outline)', fontStyle: scheduleEntry.lunch ? 'normal' : 'italic', fontWeight: 500 }}>
                    {scheduleEntry.lunch || 'Not set'}
                  </p>
                </div>

                {/* Dinner */}
                <div style={{ padding: '0.625rem', background: 'var(--surface-low)', borderRadius: '0.625rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: '#7c3aed', display: 'flex' }}>{mealIcons.dinner}</span>
                    <p style={{ fontWeight: 800, fontSize: '0.7rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Dinner</p>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: scheduleEntry.dinner ? 'var(--on-surface)' : 'var(--outline)', fontStyle: scheduleEntry.dinner ? 'normal' : 'italic', fontWeight: 500 }}>
                    {scheduleEntry.dinner || 'Not set'}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
