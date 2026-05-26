"use client";

import React, { useState } from 'react';
import { Menu, X, Building } from 'lucide-react';

interface DashboardLayoutProps {
  sidebar: React.ReactElement;
  children: React.ReactNode;
  portalType: 'admin' | 'student';
}

export function DashboardLayout({ sidebar, children, portalType }: DashboardLayoutProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Clone sidebar component and inject isOpen and onClose props
  const sidebarWithProps = React.cloneElement(sidebar, {
    // @ts-ignore
    isOpen,
    onClose: () => setIsOpen(false),
  });

  const isStudent = portalType === 'student';
  const headerBg = isStudent ? '#1a0a3d' : '#0a1628';
  const iconGradient = isStudent 
    ? 'linear-gradient(135deg, #635983, #d8cafc)' 
    : 'linear-gradient(135deg, #0060ad, #68abff)';

  return (
    <div className="dashboard-layout relative">
      {/* Sidebar Slot */}
      {sidebarWithProps}

      {/* Mobile Sidebar Overlay Backdrop */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden transition-opacity duration-300 animate-fade-in"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      )}

      {/* Main Content Area */}
      <div className="main-content flex-1 flex flex-col min-h-screen min-w-0" style={{ background: 'var(--surface)' }}>
        {/* Sticky Mobile Header */}
        <header 
          className="sticky top-0 z-30 lg:hidden flex items-center justify-between px-4 py-3 text-white shadow-md"
          style={{ 
            background: headerBg, 
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button 
              onClick={() => setIsOpen(true)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.25rem',
                borderRadius: '0.375rem'
              }}
              aria-label="Open menu"
            >
              <Menu size={24} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ 
                width: 28, 
                height: 28, 
                borderRadius: '0.5rem', 
                background: iconGradient, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)' 
              }}>
                <Building size={14} color="white" />
              </div>
              <span style={{ fontWeight: 800, fontSize: '0.95rem', letterSpacing: '-0.02em' }}>
                PGable <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>
                  {isStudent ? 'Student' : 'Admin'}
                </span>
              </span>
            </div>
          </div>
          <div>
            {/* If open, show a close option on the header as well */}
            {isOpen && (
              <button 
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  padding: '0.25rem'
                }}
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {children}
        </div>
      </div>
    </div>
  );
}
