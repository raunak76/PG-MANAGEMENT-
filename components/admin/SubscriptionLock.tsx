import React from 'react';
import Link from 'next/link';
import { Lock, Sparkles, CreditCard, ArrowRight } from 'lucide-react';

interface SubscriptionLockProps {
  featureName: string;
  requiredPlan: string;
  description: string;
}

export function SubscriptionLock({ featureName, requiredPlan, description }: SubscriptionLockProps) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '70vh',
      padding: '2rem',
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    }}>
      <div style={{
        background: '#0d1f3d',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '2rem',
        padding: '3.5rem 2.5rem',
        maxWidth: '520px',
        width: '100%',
        textAlign: 'center',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
        color: 'white',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Glow behind lock icon */}
        <div style={{
          position: 'absolute',
          top: '-20%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '200px',
          height: '200px',
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0) 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ 
          width: 60, 
          height: 60, 
          borderRadius: '1.25rem', 
          background: 'rgba(139, 92, 246, 0.12)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          color: '#a78bfa', 
          margin: '0 auto 1.5rem',
          boxShadow: '0 8px 24px rgba(139, 92, 246, 0.1)'
        }}>
          <Lock size={28} />
        </div>

        <div style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          gap: '0.4rem', 
          padding: '0.35rem 0.85rem', 
          borderRadius: '9999px', 
          background: 'rgba(167, 139, 250, 0.1)', 
          border: '1px solid rgba(167, 139, 250, 0.2)', 
          marginBottom: '1rem', 
          fontSize: '0.75rem', 
          fontWeight: 700, 
          color: '#a78bfa',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          <Sparkles size={12} /> {requiredPlan} Feature
        </div>

        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'white', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
          Unlock {featureName}
        </h2>
        
        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          {description} Upgrading will unlock full access to this feature instantly, along with increased limits.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <Link 
            href="/pricing" 
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              background: 'linear-gradient(135deg, #8b5cf6, #d946ef)',
              color: 'white',
              padding: '0.9rem',
              borderRadius: '1rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              textDecoration: 'none',
              boxShadow: '0 10px 20px rgba(139,92,246,0.3)',
              transition: 'all 200ms ease'
            }}
          >
            <CreditCard size={18} /> View Pricing & Upgrade <ArrowRight size={16} />
          </Link>
          
          <Link 
            href="/admin/billing"
            style={{
              color: 'rgba(255,255,255,0.4)',
              fontSize: '0.85rem',
              fontWeight: 600,
              textDecoration: 'none',
              marginTop: '0.5rem'
            }}
          >
            Check your current billing details
          </Link>
        </div>
      </div>
    </div>
  );
}
