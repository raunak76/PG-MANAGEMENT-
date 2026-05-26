'use client';

import Link from 'next/link';
import { Building2, Shield, Zap, CheckCircle, ArrowRight } from 'lucide-react';
import { SignupForm } from '@/components/auth/SignupForm';

export default function CreateAccountPage() {
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", background: '#0a1628', minHeight: '100vh', color: 'white' }}>
      {/* ── NAVBAR ─────────────────────────────────────────────── */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backdropFilter: 'blur(8px)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', color: 'white' }}>
          <div style={{ width: 36, height: 36, borderRadius: '0.75rem', background: 'linear-gradient(135deg, #0060ad, #68abff)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={20} color="white" />
          </div>
          <span style={{ fontWeight: 800, fontSize: 'clamp(1rem, 3vw, 1.2rem)', letterSpacing: '-0.02em' }}>PGable</span>
        </Link>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link href="/sign-in" style={{ padding: '0.5rem 1rem', borderRadius: '9999px', border: '1px solid rgba(255,255,255,0.2)', color: 'white', textDecoration: 'none', fontSize: 'clamp(0.75rem, 2vw, 0.9rem)', fontWeight: 600, transition: 'all 200ms ease' }}>
            Admin Login
          </Link>
          <Link href="/student-login" style={{ padding: '0.5rem 1rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #0060ad, #68abff)', color: 'white', textDecoration: 'none', fontSize: 'clamp(0.75rem, 2vw, 0.9rem)', fontWeight: 600 }}>
            Student Login
          </Link>
        </div>
      </nav>

      {/* ── MAIN CONTENT ───────────────────────────────────────── */}
      <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', padding: 'clamp(5rem, 10vh, 6rem) clamp(1rem, 5vw, 2rem) clamp(1rem, 5vw, 2rem)' }}>
        {/* Left Side - Info (Hidden on mobile, shown on larger screens) */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '1.5rem', minWidth: 0 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.85rem', borderRadius: '9999px', background: 'rgba(0,96,173,0.2)', border: '1px solid rgba(104,171,255,0.3)', marginBottom: '1.25rem', fontSize: 'clamp(0.7rem, 2vw, 0.8rem)', fontWeight: 600, color: '#68abff' }}>
              <Zap size={14} />
              New PG Owner?
            </div>
            <h1 style={{ fontSize: 'clamp(1.75rem, 6vw, 3rem)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.04em', marginBottom: '1rem' }}>
              Start Your PG
              <br />
              <span style={{ background: 'linear-gradient(135deg, #68abff, #0060ad)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                Management Journey
              </span>
            </h1>
            <p style={{ fontSize: 'clamp(0.95rem, 2vw, 1.05rem)', color: 'rgba(255,255,255,0.65)', lineHeight: 1.7 }}>
              Create your account in minutes and start managing your PG like a pro. Get instant access to our full-featured admin dashboard.
            </p>
          </div>

          {/* Features List */}
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {[
              'Manage rooms and occupancy',
              'Track payments automatically',
              'Handle complaints efficiently',
              'Schedule mess meals weekly',
            ].map((feature, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'rgba(0,96,173,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <CheckCircle size={16} color="#68abff" />
                </div>
                <span style={{ fontSize: 'clamp(0.85rem, 2vw, 0.95rem)', color: 'rgba(255,255,255,0.7)' }}>{feature}</span>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginTop: '1rem' }}>
            <div>
              <p style={{ fontSize: 'clamp(1.25rem, 4vw, 1.5rem)', fontWeight: 800, color: '#68abff' }}>500+</p>
              <p style={{ fontSize: 'clamp(0.75rem, 2vw, 0.85rem)', color: 'rgba(255,255,255,0.5)', marginTop: '0.25rem' }}>Active Students</p>
            </div>
            <div>
              <p style={{ fontSize: 'clamp(1.25rem, 4vw, 1.5rem)', fontWeight: 800, color: '#68abff' }}>50+</p>
              <p style={{ fontSize: 'clamp(0.75rem, 2vw, 0.85rem)', color: 'rgba(255,255,255,0.5)', marginTop: '0.25rem' }}>Properties</p>
            </div>
          </div>
        </div>

        {/* Right Side - Form */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0 }}>
          <div style={{ padding: 'clamp(1.5rem, 4vw, 2.5rem)', borderRadius: '1.5rem', background: 'linear-gradient(135deg, rgba(0,96,173,0.08), rgba(104,171,255,0.05))', border: '1px solid rgba(104,171,255,0.2)', backdropFilter: 'blur(10px)' }}>
            <h2 style={{ fontSize: 'clamp(1.25rem, 4vw, 1.5rem)', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
              Create Your Account
            </h2>
            <p style={{ fontSize: 'clamp(0.85rem, 2vw, 0.9rem)', color: 'rgba(255,255,255,0.6)', marginBottom: '1.5rem' }}>
              Join thousands of PG owners using PGable
            </p>

            <SignupForm />
          </div>

          {/* Security Badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', marginTop: '1.25rem', fontSize: 'clamp(0.7rem, 2vw, 0.8rem)', color: 'rgba(255,255,255,0.5)' }}>
            <Shield size={16} />
            <span>Your data is secured with enterprise-grade encryption</span>
          </div>
        </div>
      </div>

      {/* ── Media Query Styles ─────────────────────────────────── */}
      <style jsx>{`
        @media (max-width: 768px) {
          div:has(h1) {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
