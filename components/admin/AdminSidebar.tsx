"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import {
  LayoutDashboard, Users, Building2, CreditCard,
  MessageSquare, Utensils, ChevronRight, Building, Megaphone, Receipt, Shield, X,
  BarChart3, BellRing, Key, Users2, Sliders, LifeBuoy
} from 'lucide-react';


const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, isPremium: true },
  { href: '/admin/students', label: 'Students', icon: Users },
  { href: '/admin/rooms', label: 'Rooms', icon: Building2 },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/reminders', label: 'Reminders', icon: BellRing, isPremium: true },
  { href: '/admin/gate-passes', label: 'Gate Passes', icon: Key, isPremium: true },
  { href: '/admin/complaints', label: 'Complaints', icon: MessageSquare },
  { href: '/admin/mess', label: 'Mess Schedule', icon: Utensils },
  { href: '/admin/staff', label: 'Staff Management', icon: Users2, isPremium: true },
  { href: '/admin/broadcasts', label: 'Broadcasts', icon: Megaphone },
  { href: '/admin/branding', label: 'Custom Branding', icon: Sliders, isPremium: true },
  { href: '/admin/support', label: 'Priority Support', icon: LifeBuoy, isPremium: true },
  { href: '/admin/billing', label: 'Billing & Plan', icon: Receipt },
  { href: '/admin/super-admin', label: 'Super Admin', icon: Shield },
];

export function AdminSidebar({ 
  isSuperAdmin = false,
  isOpen = false,
  onClose
}: { 
  isSuperAdmin?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside
      className={`sidebar ${isOpen ? 'open' : ''}`}
      style={{
        background: 'linear-gradient(180deg, #0a1628 0%, #0d2050 100%)',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* Logo */}
      <div style={{ padding: '1.5rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <div style={{ width: 38, height: 38, borderRadius: '0.75rem', background: 'linear-gradient(135deg, #0060ad, #68abff)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(0,96,173,0.4)', flexShrink: 0 }}>
            <Building size={20} color="white" />
          </div>
          <div>
            <p style={{ fontWeight: 800, fontSize: '1rem', color: 'white', lineHeight: 1, letterSpacing: '-0.02em' }}>PGable</p>
            <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.15rem', fontWeight: 600 }}>Admin Portal</p>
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
        <p style={{ fontSize: '0.65rem', fontWeight: 700, color: 'rgba(255,255,255,0.25)', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '0 0.5rem', marginBottom: '0.5rem' }}>
          Management
        </p>
        {navItems
          .filter((item) => item.href !== '/admin/super-admin' || isSuperAdmin)
          .map(({ href, label, icon: Icon, isPremium }) => {
          const isActive = pathname === href || (href !== '/admin' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.7rem 0.875rem',
                borderRadius: '0.875rem',
                marginBottom: '0.2rem',
                textDecoration: 'none',
                transition: 'all 200ms ease',
                background: isActive ? 'rgba(104,171,255,0.12)' : 'transparent',
                color: isActive ? '#68abff' : 'rgba(255,255,255,0.55)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.875rem',
                position: 'relative',
              }}
            >
              {isActive && (
                <span style={{ position: 'absolute', left: 0, top: '20%', bottom: '20%', width: 3, background: 'linear-gradient(180deg, #0060ad, #68abff)', borderRadius: '0 4px 4px 0' }} />
              )}
              <Icon size={18} style={{ flexShrink: 0 }} />
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {label}
              </span>
              {isPremium && (
                <span style={{
                  fontSize: '0.65rem',
                  fontWeight: 800,
                  color: '#fbbf24',
                  background: 'rgba(251, 191, 36, 0.1)',
                  border: '1px solid rgba(251, 191, 36, 0.2)',
                  padding: '0.1rem 0.35rem',
                  borderRadius: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.02em',
                  marginLeft: 'auto',
                  flexShrink: 0
                }}>
                  Premium
                </span>
              )}
              {isActive && !isPremium && <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: 0.6, flexShrink: 0 }} />}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <UserButton />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {isSuperAdmin ? 'Super Admin' : 'PG Owner'}
          </p>
          <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)', marginTop: '0.1rem' }}>
            {isSuperAdmin ? 'Platform Admin' : 'PG Administrator'}
          </p>
        </div>
      </div>
    </aside>
  );
}
