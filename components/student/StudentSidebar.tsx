"use client";

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  MessageSquare,
  Utensils,
  PlusCircle,
  Building,
  LogOut,
  Megaphone,
  X,
  Key,
} from 'lucide-react'

const navItems = [
  { href: '/student', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/student/broadcasts', label: 'Announcements', icon: Megaphone },
  { href: '/student/room', label: 'My Room', icon: Building2 },
  { href: '/student/payments', label: 'Payments', icon: CreditCard },
  { href: '/student/mess', label: 'Mess Schedule', icon: Utensils },
  { href: '/student/gate-passes', label: 'Gate Passes', icon: Key },
  { href: '/student/complaints', label: 'My Complaints', icon: MessageSquare },
  { href: '/student/complaints/new', label: 'New Complaint', icon: PlusCircle },
]

export function StudentSidebar({
  isOpen = false,
  onClose,
  studentName = 'Student',
  avatarUrl = ''
}: {
  isOpen?: boolean;
  onClose?: () => void;
  studentName?: string;
  avatarUrl?: string;
}) {
  const pathname = usePathname()

  // Helper to extract student initials for avatar fallback
  const getInitials = (nameStr: string) => {
    if (!nameStr) return 'ST';
    const parts = nameStr.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  return (
    <aside
      className={`sidebar ${isOpen ? 'open' : ''}`}
      style={{
        background: 'linear-gradient(180deg, #1a0a3d 0%, #2d1569 100%)',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: '1.5rem 1.25rem',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: '0.75rem',
              background: 'linear-gradient(135deg, #635983, #d8cafc)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(99,89,131,0.4)',
              flexShrink: 0,
            }}
          >
            <Building size={20} color="white" />
          </div>
          <div>
            <p
              style={{
                fontWeight: 800,
                fontSize: '1rem',
                color: 'white',
                lineHeight: 1,
                letterSpacing: '-0.02em',
              }}
            >
              PGable
            </p>
            <p
              style={{
                fontSize: '0.7rem',
                color: 'rgba(255,255,255,0.4)',
                marginTop: '0.15rem',
                fontWeight: 600,
              }}
            >
              Student Portal
            </p>
          </div>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className="lg:hidden p-1 text-white/60 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
            style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '1rem 0.75rem', overflowY: 'auto' }} onClick={() => onClose && onClose()}>
        <p
          style={{
            fontSize: '0.65rem',
            fontWeight: 700,
            color: 'rgba(255,255,255,0.25)',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            padding: '0 0.5rem',
            marginBottom: '0.5rem',
          }}
        >
          My Portal
        </p>
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive =
            pathname === href || (href !== '/student' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '0.75rem 1rem',
                borderRadius: '0.75rem',
                marginBottom: '0.25rem',
                textDecoration: 'none',
                transition: 'all 200ms ease',
                background: isActive 
                  ? 'linear-gradient(135deg, rgba(79, 70, 229, 0.2) 0%, rgba(124, 58, 237, 0.25) 100%)' 
                  : 'transparent',
                color: isActive ? '#ffffff' : 'rgba(255,255,255,0.6)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.85rem',
                position: 'relative',
                border: isActive ? '1px solid rgba(139, 92, 246, 0.2)' : '1px solid transparent',
              }}
            >
              {isActive && (
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: '25%',
                    bottom: '25%',
                    width: 3.5,
                    background: '#8b5cf6',
                    borderRadius: '0 4px 4px 0',
                  }}
                />
              )}
              <Icon size={18} style={{ flexShrink: 0, opacity: isActive ? 1 : 0.7 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div
        style={{
          padding: '1rem 1.25rem',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        {avatarUrl ? (
          <img 
            src={avatarUrl} 
            alt={studentName}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid rgba(255,255,255,0.1)'
            }}
          />
        ) : (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #635983, #d8cafc)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.75rem',
              color: 'white',
              border: '2px solid rgba(255,255,255,0.1)'
            }}
          >
            {getInitials(studentName)}
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'white',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {studentName}
          </p>
          <p
            style={{
              fontSize: '0.7rem',
              color: 'rgba(255,255,255,0.35)',
              marginTop: '0.1rem',
            }}
          >
            Student Resident
          </p>
        </div>
        <form action="/api/student/logout" method="POST">
          <button 
            type="submit" 
            style={{ 
              background: 'transparent', 
              border: 'none', 
              cursor: 'pointer', 
              color: 'rgba(255,255,255,0.5)', 
              padding: '0.35rem',
              borderRadius: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s'
            }}
            title="Log Out"
            onMouseOver={(e) => e.currentTarget.style.color = '#fff'}
            onMouseOut={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.5)'}
          >
            <LogOut size={16} />
          </button>
        </form>
      </div>
    </aside>
  )
}