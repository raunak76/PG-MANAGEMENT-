'use client';

import { useState } from 'react';
import { SignIn } from '@clerk/nextjs';
import Link from 'next/link';
import { 
  Building2, Mail, Lock, Eye, EyeOff, Loader2, 
  ArrowRight, ShieldAlert, Sparkles, User, HelpCircle 
} from 'lucide-react';
import { toast } from 'sonner';

export default function SignInPage() {
  const [activeTab, setActiveTab] = useState<'credentials' | 'clerk'>('credentials');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  async function handleCredentialsSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const fd = new FormData(e.currentTarget);
    const email = fd.get('email') as string;
    const password = fd.get('password') as string;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success('Login successful! Redirecting to dashboard...');
        window.location.href = data.redirectUrl || '/admin/dashboard';
      } else {
        const data = await res.json();
        setError(data.error || 'Invalid email or password');
        setLoading(false);
      }
    } catch (err) {
      console.error('Login submit error:', err);
      setError('Connection error. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="login-wrapper relative min-h-screen bg-[#040612] overflow-x-hidden flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      
      {/* CSS Styling */}
      <style jsx global>{`
        .login-wrapper {
          font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
          background: radial-gradient(circle at top left, rgba(79, 70, 229, 0.15) 0%, transparent 60%),
                      radial-gradient(circle at bottom right, rgba(139, 92, 246, 0.12) 0%, transparent 60%),
                      #040612;
        }

        .dot-grid {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.015) 1px, transparent 1px);
          background-size: 32px 32px;
          z-index: 1;
          pointer-events: none;
        }

        .login-container {
          width: 100%;
          max-width: 1200px;
          min-height: calc(100vh - 120px);
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          z-index: 10;
          padding: 40px 20px;
        }

        .login-card-container {
          width: 100%;
          max-width: 500px;
          background: rgba(255, 255, 255, 0.98);
          border-radius: 32px;
          padding: 40px;
          box-shadow: 0 30px 60px rgba(0, 0, 0, 0.5);
          display: flex;
          flex-direction: column;
          gap: 24px;
          border: 1px solid rgba(255, 255, 255, 0.9);
        }

        @media (max-width: 640px) {
          .login-card-container {
            padding: 32px 20px;
          }
        }

        .brand-logo-icon {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto;
          box-shadow: 0 8px 24px rgba(79, 70, 229, 0.35);
          color: #ffffff;
        }

        .login-title {
          font-size: 32px;
          font-weight: 800;
          color: #0f172a;
          text-align: center;
          line-height: 1.2;
          letter-spacing: -0.02em;
        }

        .login-subtitle {
          font-size: 14px;
          font-weight: 500;
          color: #64748b;
          text-align: center;
          margin-top: 6px;
        }

        .tab-button {
          flex: 1;
          padding: 10px;
          font-size: 14px;
          font-weight: 700;
          border: none;
          background: transparent;
          color: #64748b;
          cursor: pointer;
          border-radius: 12px;
          transition: all 0.2s;
        }

        .tab-button.active {
          background: #ffffff;
          color: #4f46e5;
          box-shadow: 0 4px 12px rgba(79, 70, 229, 0.08);
        }

        .input-group {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-field {
          width: 100%;
          height: 52px;
          border-radius: 16px;
          border: 2px solid #e2e8f0;
          background: #f8fafc;
          padding-left: 48px;
          padding-right: 16px;
          font-size: 14px;
          font-weight: 600;
          color: #0f172a;
          transition: all 0.2s;
          outline: none;
        }

        .input-field:focus {
          border-color: #4f46e5;
          background: #ffffff;
          box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.12);
        }

        .login-submit-btn {
          width: 100%;
          height: 52px;
          border-radius: 16px;
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
          color: #ffffff;
          font-weight: 800;
          font-size: 14px;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 6px 20px rgba(79, 70, 229, 0.25);
          transition: all 0.2s;
        }

        .login-submit-btn:hover {
          box-shadow: 0 8px 24px rgba(79, 70, 229, 0.35);
          transform: translateY(-1px);
        }

        .clerk-wrapper {
          display: flex;
          justify-content: center;
          width: 100%;
          animation: fadeIn 200ms ease-out;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Background dot grid */}
      <div className="dot-grid"></div>

      {/* Main Container */}
      <div className="login-container">
        <div className="login-card-container">
          {/* Logo */}
          <div className="brand-logo-icon">
            <Building2 size={32} />
          </div>

          {/* Titles */}
          <div>
            <h2 className="login-title">PGable Admin Login</h2>
            <p className="login-subtitle">Manage residents, rooms, and billing in one platform</p>
          </div>

          {/* Tabs Navigation */}
          <div style={{
            display: 'flex',
            background: '#f1f5f9',
            padding: '6px',
            borderRadius: '16px',
            border: '1px solid #e2e8f0'
          }}>
            <button
              type="button"
              className={`tab-button ${activeTab === 'credentials' ? 'active' : ''}`}
              onClick={() => setActiveTab('credentials')}
            >
              Credentials
            </button>
            <button
              type="button"
              className={`tab-button ${activeTab === 'clerk' ? 'active' : ''}`}
              onClick={() => setActiveTab('clerk')}
            >
              Clerk Account
            </button>
          </div>

          {/* Error Message */}
          {error && activeTab === 'credentials' && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fee2e2',
              color: '#b91c1c',
              padding: '14px',
              borderRadius: '16px',
              fontSize: '13px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <ShieldAlert size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Tab 1: Credentials Login */}
          {activeTab === 'credentials' && (
            <form onSubmit={handleCredentialsSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Email */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left' }}>
                <label htmlFor="email" style={{ fontSize: '11px', fontWeight: 900, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Email Address
                </label>
                <div className="input-group">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="admin@pgable.com"
                    required
                    disabled={loading}
                    className="input-field"
                  />
                  <span style={{ position: 'absolute', left: '16px', color: '#94a3b8' }}>
                    <Mail size={18} />
                  </span>
                </div>
              </div>

              {/* Password */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left' }}>
                <label htmlFor="password" style={{ fontSize: '11px', fontWeight: 900, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Password
                </label>
                <div className="input-group">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    required
                    disabled={loading}
                    className="input-field"
                  />
                  <span style={{ position: 'absolute', left: '16px', color: '#94a3b8' }}>
                    <Lock size={18} />
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '16px',
                      background: 'none',
                      border: 'none',
                      color: '#94a3b8',
                      cursor: 'pointer',
                      padding: '4px'
                    }}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="login-submit-btn"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Tab 2: Clerk Login */}
          {activeTab === 'clerk' && (
            <div className="clerk-wrapper">
              <SignIn routing="hash" />
            </div>
          )}

          {/* Links */}
          <div style={{
            paddingTop: '16px',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            textAlign: 'center',
            fontSize: '12px'
          }}>
            <p style={{ color: '#64748b', fontWeight: 600 }}>
              New PG owner?{' '}
              <Link href="/create-account" style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 700 }} className="hover:underline">
                Create PG Account
              </Link>
            </p>
            <p style={{ color: '#64748b', fontWeight: 600 }}>
              Are you a student?{' '}
              <Link href="/student-login" style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 700 }} className="hover:underline">
                Student Portal
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer style={{
        width: '100%',
        maxWidth: '1200px',
        margin: '0 auto',
        paddingTop: '24px',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: '#64748b',
        fontSize: '12px',
        position: 'relative',
        zIndex: 10
      }}>
        <div>© 2026 PGable. All rights reserved.</div>
        <div style={{ display: 'flex', gap: '20px', fontWeight: 600 }}>
          <Link href="/" style={{ color: '#64748b', textDecoration: 'none' }} className="hover:text-slate-300">Home</Link>
          <a href="#" style={{ color: '#64748b', textDecoration: 'none' }} className="hover:text-slate-300">Support</a>
        </div>
      </footer>
    </div>
  );
}
