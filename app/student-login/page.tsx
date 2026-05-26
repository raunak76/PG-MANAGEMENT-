'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { 
  User, ArrowRight, ShieldAlert, Sparkles, 
  Building2, Eye, EyeOff, CreditCard, 
  MessageSquare, Lock, BellRing, Loader2, HelpCircle,
  Calendar, CheckCircle2, Shield, Key
} from 'lucide-react';
import { toast } from 'sonner';

export default function StudentLoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    
    try {
      const res = await fetch('/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(fd)),
      });
      
      if (res.ok) {
        toast.success('Login successful! Redirecting...');
        window.location.href = '/student'; // Redirect to student dashboard
      } else {
        const data = await res.json();
        setError(data.error || 'Invalid Student ID or Password');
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
      
      {/* Vanilla CSS styling overrides for precise desktop sizing and layouts */}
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
          max-width: 1400px;
          min-height: calc(100vh - 80px);
          margin: 0 auto;
          padding: 40px 60px;
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          align-items: center;
          gap: 80px;
          position: relative;
          z-index: 10;
        }

        @media (max-width: 1024px) {
          .login-container {
            grid-template-columns: 1fr;
            gap: 50px;
            padding: 40px 20px;
            min-height: auto;
          }
        }

        .left-heading {
          font-size: 72px;
          font-weight: 800;
          line-height: 1.1;
          letter-spacing: -0.03em;
          color: #ffffff;
        }

        @media (max-width: 768px) {
          .left-heading {
            font-size: 42px;
          }
        }

        .left-subtitle {
          max-width: 520px;
          font-size: 20px;
          font-weight: 500;
          line-height: 1.6;
          color: #94a3b8;
          margin-top: 16px;
          margin-bottom: 40px;
        }

        @media (max-width: 768px) {
          .left-subtitle {
            font-size: 16px;
            margin-bottom: 28px;
          }
        }

        .feature-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
          margin-bottom: 40px;
          max-width: 600px;
        }

        @media (max-width: 640px) {
          .feature-grid {
            grid-template-columns: 1fr;
          }
        }

        .feature-card {
          height: 90px;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 20px;
          padding: 16px 20px;
          display: flex;
          align-items: center;
          gap: 16px;
          backdrop-filter: blur(8px);
          transition: all 0.25s ease-in-out;
        }

        .feature-card:hover {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.12);
          transform: translateY(-2px);
        }

        .dashboard-preview {
          width: 520px;
          height: 280px;
          background: rgba(15, 23, 42, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 28px;
          padding: 24px;
          backdrop-filter: blur(12px);
          overflow: hidden;
          box-shadow: 0 30px 60px rgba(0, 0, 0, 0.45);
          display: flex;
          gap: 20px;
        }

        @media (max-width: 640px) {
          .dashboard-preview {
            width: 100%;
            height: auto;
            min-height: 260px;
            flex-direction: column;
            gap: 16px;
          }
        }

        .login-card-container {
          width: 460px;
          background: rgba(255, 255, 255, 0.97);
          border-radius: 32px;
          padding: 48px;
          box-shadow: 0 30px 60px rgba(0, 0, 0, 0.5);
          display: flex;
          flex-direction: column;
          gap: 28px;
          border: 1px solid rgba(255, 255, 255, 0.9);
          margin: 0 auto;
        }

        @media (max-width: 640px) {
          .login-card-container {
            width: 100%;
            padding: 32px 20px;
          }
        }

        .circular-avatar-icon {
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto;
          box-shadow: 0 8px 24px rgba(59, 130, 246, 0.35);
          color: #ffffff;
        }

        .login-title {
          font-size: 42px;
          font-weight: 800;
          color: #0f172a;
          text-align: center;
          line-height: 1.1;
          letter-spacing: -0.02em;
        }

        @media (max-width: 640px) {
          .login-title {
            font-size: 32px;
          }
        }

        .login-subtitle {
          font-size: 16px;
          font-weight: 600;
          color: #64748b;
          text-align: center;
          margin-top: 6px;
        }

        .input-group {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-field {
          width: 100%;
          height: 58px;
          border-radius: 18px;
          border: 2px solid #e2e8f0;
          background: #f8fafc;
          padding-left: 52px;
          padding-right: 16px;
          font-size: 16px;
          font-weight: 600;
          color: #0f172a;
          transition: all 0.2s;
          outline: none;
        }

        .input-field:focus {
          border-color: #3b82f6;
          background: #ffffff;
          box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.12);
        }

        .login-submit-btn {
          width: 100%;
          height: 58px;
          border-radius: 18px;
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
          color: #ffffff;
          font-weight: 800;
          font-size: 16px;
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
          transform: translateY(-1px);
          box-shadow: 0 8px 24px rgba(79, 70, 229, 0.35);
        }

        .login-submit-btn:active {
          transform: translateY(1px);
        }
      `}</style>

      {/* Subtle dot texture background */}
      <div className="dot-grid"></div>

      {/* Center Layout Container */}
      <div className="login-container">
        
        {/* LEFT COLUMN: BRANDING & FEATURES GRID & DETAILED PREVIEW */}
        <div className="flex flex-col text-left">
          
          {/* Brand header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#4f46e5] to-[#7c3aed] flex items-center justify-center shadow-lg border border-indigo-400/10">
              <Building2 size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              PGable
            </span>
            <span className="text-[9px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-400/15 text-indigo-300">
              Student Hub
            </span>
          </div>

          {/* Heading with color highlight */}
          <h1 className="left-heading">
            Smart PG Management<br />
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Made Simple
            </span>
          </h1>

          {/* Subtitle */}
          <p className="left-subtitle">
            Manage your PG life easily. Access announcements, payments, complaints and more — all in one place.
          </p>

          {/* Feature Grid (2x2) */}
          <div className="feature-grid">
            
            {/* Feature 1 */}
            <div className="feature-card">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/15 flex-shrink-0">
                <Shield size={16} />
              </div>
              <div>
                <h4 className="text-xs font-black text-white">Secure & Private</h4>
                <p className="text-[11px] text-slate-450 mt-0.5">End-to-end data encryption safeguards.</p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="feature-card">
              <div className="w-9 h-9 rounded-xl bg-[#7c3aed]/10 flex items-center justify-center text-[#9061f9] border border-[#7c3aed]/15 flex-shrink-0">
                <Key size={16} />
              </div>
              <div>
                <h4 className="text-xs font-black text-white">Easy Access</h4>
                <p className="text-[11px] text-slate-450 mt-0.5">Automated curfews and gate pass approvals.</p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="feature-card">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/15 flex-shrink-0">
                <CreditCard size={16} />
              </div>
              <div>
                <h4 className="text-xs font-black text-white">Track Payments</h4>
                <p className="text-[11px] text-slate-450 mt-0.5">Online rental desk and verification receipt ledger.</p>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="feature-card">
              <div className="w-9 h-9 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-400 border border-pink-500/15 flex-shrink-0">
                <MessageSquare size={16} />
              </div>
              <div>
                <h4 className="text-xs font-black text-white">Raise Complaints</h4>
                <p className="text-[11px] text-slate-450 mt-0.5">Direct complaint submission and tracking feedback.</p>
              </div>
            </div>

          </div>

          {/* ONE LARGE DASHBOARD PREVIEW CARD (520px x 280px) */}
          <div className="dashboard-preview">
            
            {/* Sidebar inside mockup */}
            <div className="w-[32%] flex flex-col justify-between pr-4 border-r border-white/5 text-xs text-slate-400 text-left">
              <div className="space-y-4">
                <div className="flex items-center gap-1.5 font-bold text-white">
                  <div className="w-5 h-5 rounded bg-indigo-650 flex items-center justify-center">
                    <Building2 size={10} className="text-white" />
                  </div>
                  <span className="text-[9px] tracking-tight">PGable Hub</span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 px-2 py-1 rounded bg-indigo-500/10 text-indigo-300 font-bold border border-indigo-500/15">
                    <span className="w-1 h-1 rounded-full bg-indigo-400"></span>
                    Dashboard
                  </div>
                  <div className="flex items-center gap-2 px-2 py-1 hover:bg-white/5 rounded transition-colors text-[10px]">
                    <CreditCard size={11} className="opacity-60" />
                    Payments
                  </div>
                  <div className="flex items-center gap-2 px-2 py-1 hover:bg-white/5 rounded transition-colors text-[10px]">
                    <Lock size={11} className="opacity-60" />
                    Gate Passes
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-1.5 p-1.5 bg-white/5 rounded-lg border border-white/5">
                <div className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-350 font-black text-[9px] flex items-center justify-center">
                  RK
                </div>
                <div className="min-w-0">
                  <p className="text-[8px] font-bold text-white truncate">R. Kumar</p>
                  <p className="text-[6px] text-slate-500 truncate">Room 304</p>
                </div>
              </div>
            </div>

            {/* Main panel inside mockup */}
            <div className="flex-1 flex flex-col justify-between text-left text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <div>
                  <h4 className="font-bold text-white text-[10px]">Overview Dashboard</h4>
                  <p className="text-[7px] text-slate-500 uppercase tracking-widest font-black">Curfew & status info</p>
                </div>
                <BellRing size={11} className="text-slate-400" />
              </div>

              {/* Status Row */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-left">
                  <span className="text-[7px] text-slate-500 font-bold uppercase block">Rent Invoice</span>
                  <span className="text-[9px] font-bold text-white flex items-center gap-1 mt-0.5">
                    <CheckCircle2 size={9} className="text-emerald-400" />
                    Paid Verified
                  </span>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-left">
                  <span className="text-[7px] text-slate-500 font-bold uppercase block">Gate pass</span>
                  <span className="text-[9px] font-bold text-indigo-300 flex items-center gap-1 mt-0.5">
                    <span className="w-1 h-1 rounded-full bg-indigo-400 animate-pulse"></span>
                    Approved
                  </span>
                </div>
              </div>

              {/* Detail row */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-2 flex items-center justify-between text-left">
                <div className="flex items-center gap-1.5">
                  <Calendar size={10} className="text-slate-400" />
                  <div>
                    <p className="text-[8px] font-bold text-white">Day Outing Pass</p>
                    <p className="text-[6px] text-slate-500">Out Today, 06:00 PM</p>
                  </div>
                </div>
                <span className="text-[7px] text-slate-400 font-bold">PASS-940A</span>
              </div>

              {/* Sparkline analytics graph mockup */}
              <div className="bg-white/5 border border-white/5 rounded-xl p-1.5">
                <div className="h-6 w-full flex items-end">
                  <svg viewBox="0 0 100 30" className="w-full h-full text-indigo-500 overflow-visible" preserveAspectRatio="none">
                    <path d="M0,20 Q20,5 40,22 T80,8 T100,18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: PERFECTLY CENTERED SAAS LOGIN CARD */}
        <div className="flex items-center justify-center w-full">
          <div className="login-card-container">
            
            {/* Circular blue-purple gradient icon at top */}
            <div className="circular-avatar-icon">
              <User size={34} />
            </div>

            {/* Headers */}
            <div className="text-center">
              <h2 className="login-title">Welcome Back 👋</h2>
              <p className="login-subtitle">Login to your student account</p>
            </div>

            {/* Error notifications */}
            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5">
                <ShieldAlert size={16} className="text-rose-600 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Credentials Fields */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Field 1: Student ID */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="studentId" className="text-xs font-black text-slate-700 uppercase tracking-wider">
                  Student ID
                </label>
                <div className="input-group">
                  <input
                    id="studentId"
                    name="studentId"
                    type="text"
                    placeholder="e.g. PG10001"
                    required
                    disabled={loading}
                    className="input-field"
                  />
                  <span className="absolute left-4 text-slate-400">
                    <User size={18} />
                  </span>
                </div>
              </div>

              {/* Field 2: Password */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="password" className="text-xs font-black text-slate-700 uppercase tracking-wider">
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
                  <span className="absolute left-4 text-slate-400">
                    <Lock size={18} />
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 p-1 text-slate-400 hover:text-slate-900 transition-colors"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Remember Checklist & Forgot Password */}
              <div className="flex items-center justify-between text-xs font-bold pt-1">
                <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  Remember Device
                </label>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.info('Please contact your PG Warden or Admin desk to reset your credential passwords.');
                  }}
                  className="text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                >
                  Forgot Password?
                </a>
              </div>

              {/* Submit CTA Button */}
              <button
                type="submit"
                disabled={loading}
                className="login-submit-btn"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Verifying Student Account...
                  </>
                ) : (
                  <>
                    Secure Sign In
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

            </form>

            {/* Assistance support links */}
            <div className="pt-4 border-t border-slate-100 text-center space-y-2">
              <p className="text-[11px] text-slate-500 font-bold flex items-center justify-center gap-1.5">
                <HelpCircle size={14} className="text-slate-400" />
                Forgot credentials? 
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.info('You can find your Student ID in the welcome email/SMS sent during PG registration.');
                  }}
                  className="text-blue-650 hover:text-blue-750 hover:underline cursor-pointer transition-colors"
                >
                  Get ID Help
                </a>
              </p>
              
              <p className="text-[10px] text-slate-450 font-medium">
                If issues persist, reach PG Office Support at 
                <span className="text-slate-650 font-bold block mt-0.5">support@pgable.com</span>
              </p>
            </div>

          </div>
        </div>

      </div>

      {/* FOOTER - Placed inside main container bottom flow */}
      <footer className="w-full max-w-7xl mx-auto mt-auto pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 text-slate-500 text-xs relative z-10">
        <div>
          © 2025 PGable. All rights reserved.
        </div>
        <div className="flex items-center gap-6 font-semibold">
          <a href="#" className="hover:text-slate-300 transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-slate-300 transition-colors">Terms & Conditions</a>
          <a href="#" className="hover:text-slate-300 transition-colors">Support</a>
        </div>
      </footer>

    </div>
  );
}
