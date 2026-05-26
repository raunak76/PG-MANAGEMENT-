import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import {
  Building2, Shield, CreditCard, Utensils, MessageSquare,
  Star, ArrowRight, CheckCircle, Users, Home, Zap
} from 'lucide-react';

export default async function LandingPage() {
  const { userId, sessionClaims } = await auth();

  // If logged in via Clerk (Admin), redirect to admin dashboard
  if (userId) {
    redirect('/admin');
  }

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", background: '#0a1628', minHeight: '100vh', color: 'white' }}>

      {/* ── NAVBAR ─────────────────────────────────────────────── */}
      <nav className="glass-dark" style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '1rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ width: 36, height: 36, borderRadius: '0.75rem', background: 'linear-gradient(135deg, #0060ad, #68abff)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={20} color="white" />
          </div>
          <span style={{ fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>PGable</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <Link href="/pricing" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600, transition: 'all 200ms ease' }}>
            Pricing
          </Link>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link href="/create-account" style={{ padding: '0.6rem 1.25rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #a855f7, #7c3aed)', color: 'white', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600, transition: 'all 200ms ease' }}>
              Create PG Account
            </Link>
            <Link href="/sign-in" style={{ padding: '0.6rem 1.25rem', borderRadius: '9999px', border: '1px solid rgba(255,255,255,0.2)', color: 'white', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600, transition: 'all 200ms ease' }}>
              Admin Login
            </Link>
            <Link href="/student-login" style={{ padding: '0.6rem 1.25rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #0060ad, #68abff)', color: 'white', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>
              Student Login
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ───────────────────────────────────────────────── */}
      <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden', padding: '6rem 2rem 4rem' }}>
        {/* Gradient orbs */}
        <div style={{ position: 'absolute', top: '15%', left: '5%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,96,173,0.3) 0%, transparent 70%)', filter: 'blur(40px)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '10%', right: '5%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(104,171,255,0.2) 0%, transparent 70%)', filter: 'blur(40px)', pointerEvents: 'none' }} />

        <div style={{ textAlign: 'center', maxWidth: 800, position: 'relative', zIndex: 1 }}>
          {/* Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 1rem', borderRadius: '9999px', background: 'rgba(0,96,173,0.2)', border: '1px solid rgba(104,171,255,0.3)', marginBottom: '2rem', fontSize: '0.8rem', fontWeight: 600, color: '#68abff' }}>
            <Zap size={14} />
            Premium PG Management Platform
          </div>

          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.04em', marginBottom: '1.5rem' }}>
            Manage Your PG with{' '}
            <span style={{ background: 'linear-gradient(135deg, #68abff, #0060ad)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Total Control
            </span>
          </h1>

          <p style={{ fontSize: '1.15rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.7, maxWidth: 580, margin: '0 auto 3rem' }}>
            A complete solution for PG owners and students. Manage rooms, track payments,
            handle complaints, and schedule meals — all in one beautiful platform.
          </p>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/create-account" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #a855f7, #7c3aed)', color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '1rem', boxShadow: '0 20px 40px rgba(168,85,247,0.3)', transition: 'all 200ms ease' }}>
              Create PG Account <ArrowRight size={18} />
            </Link>
            <Link href="/student-login" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #0060ad, #68abff)', color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '1rem', boxShadow: '0 20px 40px rgba(0,96,173,0.3)', transition: 'all 200ms ease' }}>
              Student Login <ArrowRight size={18} />
            </Link>
            <Link href="/sign-in" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2rem', borderRadius: '9999px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', textDecoration: 'none', fontWeight: 600, fontSize: '1rem' }}>
              Admin Login
            </Link>
          </div>

          {/* Trust badges */}
          <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', marginTop: '3rem', flexWrap: 'wrap' }}>
            {[
              { icon: <Users size={16} />, text: '500+ Students' },
              { icon: <Building2 size={16} />, text: '50+ Properties' },
              { icon: <Star size={16} />, text: '4.9/5 Rating' },
            ].map(({ icon, text }) => (
              <div key={text} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', fontWeight: 600 }}>
                {icon} {text}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ───────────────────────────────────────────── */}
      <section style={{ padding: '5rem 2rem', background: 'rgba(255,255,255,0.02)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <p style={{ color: '#68abff', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Everything You Need</p>
            <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Built for Admins & Students
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {[
              {
                icon: <Home size={24} />, color: '#0060ad',
                title: 'Room Management',
                desc: 'Manage AC/Non-AC rooms, floor-wise occupancy, and assign students with a single click.',
              },
              {
                icon: <CreditCard size={24} />, color: '#635983',
                title: 'Payment Tracking',
                desc: 'Track rent, mess fees, and deposits. Mark payments as paid, pending, or overdue instantly.',
              },
              {
                icon: <MessageSquare size={24} />, color: '#00796b',
                title: 'Complaint System',
                desc: 'Students raise complaints; Admins respond and update status. Full priority tracking.',
              },
              {
                icon: <Utensils size={24} />, color: '#b45309',
                title: 'Mess Schedule',
                desc: 'Admins manage weekly meal menus dynamically. Students view today\'s meals instantly.',
              },
              {
                icon: <Shield size={24} />, color: '#a83836',
                title: 'Role-Based Access',
                desc: 'Clerk-powered auth ensures Admins and Students only access what\'s meant for them.',
              },
              {
                icon: <Zap size={24} />, color: '#1a7f4e',
                title: 'Real-Time Sync',
                desc: 'Every action syncs instantly to Neon PostgreSQL. Data is always accurate and up-to-date.',
              },
            ].map(({ icon, color, title, desc }) => (
              <div key={title} style={{ padding: '2rem', borderRadius: '1.5rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', transition: 'all 300ms ease' }}>
                <div style={{ width: 48, height: 48, borderRadius: '0.875rem', background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', color }}>
                  {icon}
                </div>
                <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.6rem' }}>{title}</h3>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.9rem', lineHeight: 1.65 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ROLES ──────────────────────────────────────────────── */}
      <section style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 800, letterSpacing: '-0.03em' }}>Two Roles, One Platform</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
            {/* Admin */}
            <div style={{ padding: '2.5rem', borderRadius: '1.5rem', background: 'linear-gradient(145deg, rgba(0,96,173,0.15), rgba(0,96,173,0.05))', border: '1px solid rgba(0,96,173,0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: '0.75rem', background: 'rgba(0,96,173,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Shield size={22} color="#68abff" />
                </div>
                <div>
                  <p style={{ fontWeight: 800, fontSize: '1.1rem' }}>Admin</p>
                  <p style={{ color: '#68abff', fontSize: '0.8rem' }}>Full Control</p>
                </div>
              </div>
              {['Manage all students & rooms', 'Record & track all payments', 'Respond to complaints', 'Edit mess schedule weekly', 'View analytics dashboard'].map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
                  <CheckCircle size={16} color="#68abff" />
                  <span style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)' }}>{item}</span>
                </div>
              ))}
            </div>

            {/* Student */}
            <div style={{ padding: '2.5rem', borderRadius: '1.5rem', background: 'linear-gradient(145deg, rgba(99,89,131,0.15), rgba(99,89,131,0.05))', border: '1px solid rgba(99,89,131,0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: '0.75rem', background: 'rgba(99,89,131,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Users size={22} color="#d8cafc" />
                </div>
                <div>
                  <p style={{ fontWeight: 800, fontSize: '1.1rem' }}>Student</p>
                  <p style={{ color: '#d8cafc', fontSize: '0.8rem' }}>Personal Dashboard</p>
                </div>
              </div>
              {['View assigned room details', 'Check payment history & dues', 'View daily mess schedule', 'Submit & track complaints', 'Update personal profile'].map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
                  <CheckCircle size={16} color="#d8cafc" />
                  <span style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)' }}>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────────── */}
      <section style={{ padding: '5rem 2rem', textAlign: 'center' }}>
        <div style={{ maxWidth: 600, margin: '0 auto', padding: '3.5rem 2rem', borderRadius: '2rem', background: 'linear-gradient(135deg, rgba(0,96,173,0.2), rgba(104,171,255,0.1))', border: '1px solid rgba(104,171,255,0.2)' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '1rem', letterSpacing: '-0.03em' }}>Ready to Get Started?</h2>
          <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '2rem', lineHeight: 1.7 }}>
            New PG owners can create an account instantly. Existing admins log in via Clerk. Students log in using IDs generated by the Admin.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/create-account" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #a855f7, #7c3aed)', color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '1rem', boxShadow: '0 20px 40px rgba(168,85,247,0.3)' }}>
              Create PG Account <ArrowRight size={18} />
            </Link>
            <Link href="/student-login" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2rem', borderRadius: '9999px', background: 'linear-gradient(135deg, #0060ad, #68abff)', color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '1rem', boxShadow: '0 20px 40px rgba(0,96,173,0.3)' }}>
              Student Portal <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────── */}
      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.08)', padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.35)', fontSize: '0.85rem' }}>
        © {new Date().getFullYear()} PGable PG Management. All rights reserved.
      </footer>
    </div>
  );
}
