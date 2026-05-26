'use client';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
  color?: string;
  bgColor?: string;
}

export function StatsCard({ title, value, icon, change, changeType = 'neutral', color = '#0060ad', bgColor = '#dbeafe' }: StatsCardProps) {
  const changeColors = { up: '#1a7f4e', down: '#a83836', neutral: '#596064' };

  return (
    <div
      className="animate-fade-in"
      style={{
        background: 'white',
        borderRadius: '1.25rem',
        padding: '1.5rem',
        boxShadow: 'var(--shadow-card)',
        border: '1px solid rgba(172,179,183,0.15)',
        transition: 'all 300ms ease',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = 'var(--shadow-elevated)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'var(--shadow-card)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div>
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
            {title}
          </p>
          <p style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', lineHeight: 1 }}>
            {value}
          </p>
        </div>
        <div style={{ width: 48, height: 48, borderRadius: '0.875rem', background: bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>
          {icon}
        </div>
      </div>
      {change && (
        <p style={{ fontSize: '0.8rem', fontWeight: 600, color: changeColors[changeType] }}>
          {changeType === 'up' ? '↑' : changeType === 'down' ? '↓' : '→'} {change}
        </p>
      )}
    </div>
  );
}
