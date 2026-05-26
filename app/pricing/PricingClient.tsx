"use client";

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Check, Shield, Sparkles, Building2, ArrowLeft, Loader2, Upload, X, FileText, Copy, QrCode } from 'lucide-react';
import Link from 'next/link';

interface PlanDetails {
  id: string;
  name: string;
  price: number;
  description: string;
  features: string[];
  maxStudents: number;
}

interface PricingClientProps {
  user: any;
  currentSubscription: any;
  plans: PlanDetails[];
}

export function PricingClient({ user, currentSubscription, plans }: PricingClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanDetails | null>(null);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string>('');
  const [utrNumber, setUtrNumber] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyUPI = () => {
    navigator.clipboard.writeText("9060436992@ybl");
    setCopied(true);
    toast.success('UPI ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSelectPlan = (plan: PlanDetails) => {
    if (!user) {
      toast.error('Please sign in as an Admin to purchase a plan.');
      router.push('/sign-in?redirect=/pricing');
      return;
    }
    
    if (user.role !== 'admin') {
      toast.error('Only PG Admins can subscribe to plans.');
      return;
    }

    if (currentSubscription && currentSubscription.planId === plan.id && currentSubscription.status === 'active') {
      toast.info('You are already subscribed to this plan.');
      return;
    }

    if (currentSubscription && currentSubscription.status === 'pending') {
      toast.error('You already have a subscription payment pending verification.');
      return;
    }

    setSelectedPlan(plan);
    setScreenshotFile(null);
    setScreenshotPreview('');
    setUtrNumber('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
        toast.error('Only JPG, PNG, and PDF formats are supported.');
        return;
      }
      setScreenshotFile(file);
      if (file.type.startsWith('image/')) {
        setScreenshotPreview(URL.createObjectURL(file));
      } else {
        setScreenshotPreview('pdf');
      }
    }
  };

  const handleCheckout = async () => {
    if (!selectedPlan) return;
    
    if (!utrNumber.trim()) {
      toast.error('Please enter the UPI Transaction ID / UTR Number.');
      return;
    }

    const utrRegex = /^[A-Za-z0-9]{8,18}$/;
    if (!utrRegex.test(utrNumber.trim())) {
      toast.error('Please enter a valid Transaction ID / UTR Number (8 to 18 alphanumeric characters).');
      return;
    }

    if (!screenshotFile) {
      toast.error('Please upload your payment screenshot/receipt.');
      return;
    }

    setLoading(selectedPlan.id);
    toast.info('Generating pending invoice...');
    
    try {
      // 1. Upload screenshot
      const formData = new FormData();
      formData.append('file', screenshotFile);
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      if (!uploadRes.ok) {
        throw new Error('Failed to upload payment screenshot. Please try again.');
      }

      const uploadData = await uploadRes.json();
      const screenshotUrl = uploadData.url;

      // 2. Generate upgrade/subscription invoice
      const res = await fetch('/api/subscription/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          planId: selectedPlan.id,
          paymentMethod: 'UPI'
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to generate invoice');
      }

      const data = await res.json();
      const invoice = data.invoice;

      // 3. Submit payment verification request
      const verifyRes = await fetch('/api/subscription/request-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: invoice.id,
          utrNumber: utrNumber.trim(),
          screenshotUrl: screenshotUrl,
          planId: selectedPlan.id
        })
      });

      if (!verifyRes.ok) {
        const verifyData = await verifyRes.json();
        throw new Error(verifyData.error || 'Payment verification request submission failed');
      }

      toast.success('Payment submitted successfully. Waiting for admin approval.');
      setSelectedPlan(null);
      router.refresh();
      router.push('/admin/billing');
    } catch (err: any) {
      toast.error(err.message || 'Payment processing failed. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  const isCurrentPlan = (planId: string) => {
    return currentSubscription && currentSubscription.planId === planId;
  };

  const getPlanColor = (planId: string) => {
    if (planId === 'starter') return '#0060ad';
    if (planId === 'pro') return '#8b5cf6';
    return '#10b981';
  };

  const getPlanBg = (planId: string) => {
    if (planId === 'starter') return 'rgba(0, 96, 173, 0.08)';
    if (planId === 'pro') return 'rgba(139, 92, 246, 0.08)';
    return 'rgba(16, 185, 129, 0.08)';
  };

  // Use static local QR code consistently
  const upiQrUrl = "/uploads/my-qr.png";

  return (
    <div style={{ minHeight: '100vh', background: '#0a1628', color: 'white', padding: '6rem 2rem 4rem', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {/* Header back button or dashboard link */}
      <div style={{ maxWidth: 1200, margin: '0 auto 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href={user ? '/admin' : '/'} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>
          <ArrowLeft size={16} /> Back to {user ? 'Dashboard' : 'Home'}
        </Link>
        {user && (
          <Link href="/admin/billing" style={{ color: '#68abff', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>
            Go to Billing Dashboard
          </Link>
        )}
      </div>

      <div style={{ textAlign: 'center', maxWidth: 800, margin: '0 auto 4rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 1rem', borderRadius: '9999px', background: 'rgba(104,171,255,0.1)', border: '1px solid rgba(104,171,255,0.2)', marginBottom: '1.5rem', fontSize: '0.8rem', fontWeight: 600, color: '#68abff' }}>
          <Sparkles size={14} /> Pricing Plans
        </div>
        <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.5rem)', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '1rem' }}>
          Flexible Pricing for PGs of{' '}
          <span style={{ background: 'linear-gradient(135deg, #68abff, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            All Sizes
          </span>
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.1rem', maxWidth: 600, margin: '0 auto' }}>
          Choose the plan that fits your PG. Start with a 14-day trial, change or cancel plans anytime.
        </p>
      </div>

      {/* Pricing cards grid */}
      <div style={{ maxWidth: 1100, margin: '0 auto 5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        {plans.map((plan) => {
          const isPro = plan.id === 'pro';
          const current = isCurrentPlan(plan.id);
          const color = getPlanColor(plan.id);
          const bg = getPlanBg(plan.id);

          return (
            <div
              key={plan.id}
              style={{
                position: 'relative',
                background: 'rgba(255,255,255,0.03)',
                border: isPro ? `2px solid ${color}` : '1px solid rgba(255,255,255,0.08)',
                borderRadius: '1.75rem',
                padding: '2.5rem 2rem',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: isPro ? `0 10px 30px -10px ${color}40` : 'none',
                transform: isPro ? 'scale(1.02)' : 'none',
                zIndex: isPro ? 2 : 1,
              }}
            >
              {isPro && (
                <div style={{
                  position: 'absolute',
                  top: '-14px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: `linear-gradient(135deg, ${color}, #a78bfa)`,
                  color: 'white',
                  padding: '0.35rem 1.25rem',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)'
                }}>
                  Most Popular
                </div>
              )}

              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'white', marginBottom: '0.5rem' }}>{plan.name}</h3>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.875rem', minHeight: '2.5rem' }}>{plan.description}</p>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', marginBottom: '2rem' }}>
                <span style={{ fontSize: '2.5rem', fontWeight: 800, color: 'white' }}>₹{plan.price}</span>
                <span style={{ color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>/month</span>
              </div>

              {/* Action Button */}
              <button
                onClick={() => handleSelectPlan(plan)}
                disabled={loading !== null || (current && currentSubscription?.status === 'active')}
                style={{
                  width: '100%',
                  padding: '0.875rem',
                  borderRadius: '1rem',
                  border: current ? '1px solid rgba(255,255,255,0.15)' : 'none',
                  background: current 
                    ? 'rgba(255,255,255,0.06)' 
                    : isPro 
                      ? `linear-gradient(135deg, ${color}, #a78bfa)` 
                      : color,
                  color: current && currentSubscription?.status === 'active' ? 'rgba(255,255,255,0.4)' : 'white',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: current && currentSubscription?.status === 'active' ? 'default' : 'pointer',
                  transition: 'all 200ms ease',
                  marginBottom: '2rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                {loading === plan.id ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : current ? (
                  `Current Plan (${currentSubscription.status.toUpperCase()})`
                ) : (
                  `Upgrade to ${plan.name}`
                )}
              </button>

              <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1.5rem', flex: 1 }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '1rem' }}>
                  What's included:
                </p>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {plan.features.map((feature, idx) => (
                    <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', fontSize: '0.875rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.4 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18, borderRadius: '50%', background: bg, color, flexShrink: 0, marginTop: '0.1rem' }}>
                        <Check size={12} strokeWidth={3} />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* Feature Comparison Table */}
      <div style={{ maxWidth: 900, margin: '0 auto 6rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'white', marginBottom: '2rem', textAlign: 'center' }}>
          Compare Features
        </h2>
        
        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '1.5rem', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '1.25rem 1.5rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>Feature</th>
                <th style={{ padding: '1.25rem 1.5rem', fontWeight: 700 }}>Starter</th>
                <th style={{ padding: '1.25rem 1.5rem', fontWeight: 700, color: '#8b5cf6' }}>Pro</th>
                <th style={{ padding: '1.25rem 1.5rem', fontWeight: 700, color: '#10b981' }}>Premium</th>
              </tr>
            </thead>
            <tbody>
              {[
                { name: 'Monthly Price', starter: '₹299', pro: '₹399', premium: '₹599' },
                { name: 'Student Capacity', starter: 'Up to 25', pro: 'Unlimited', premium: 'Unlimited' },
                { name: 'Room Allocation', starter: 'Yes', pro: 'Yes', premium: 'Yes' },
                { name: 'Complaint System', starter: 'Yes', pro: 'Yes', premium: 'Yes' },
                { name: 'Mess Schedule', starter: 'Yes', pro: 'Yes', premium: 'Yes' },
                { name: 'Payment Tracking', starter: 'No', pro: 'Yes', premium: 'Yes' },
                { name: 'Broadcast System', starter: 'No', pro: 'Yes', premium: 'Yes' },
                { name: 'QR Payment Support', starter: 'No', pro: 'Yes', premium: 'Yes' },
                { name: 'Analytics', starter: 'Basic', pro: 'Better', premium: 'Advanced' },
                { name: 'Ledger Reports (PDF/CSV)', starter: 'No', pro: 'No', premium: 'Yes' },
                { name: 'Custom White-Label Branding', starter: 'No', pro: 'No', premium: 'Yes' },
                { name: 'Auto Reminders Gateway', starter: 'No', pro: 'No', premium: 'Yes' },
                { name: 'Multi-Staff / Sub-accounts', starter: 'No', pro: 'No', premium: 'Yes' },
                { name: 'Digital Gate Passes System', starter: 'No', pro: 'No', premium: 'Yes' },
                { name: 'Priority Technical Support', starter: 'No', pro: 'No', premium: 'Yes' },
              ].map((row, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '1rem 1.5rem', fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{row.name}</td>
                  <td style={{ padding: '1rem 1.5rem', color: 'rgba(255,255,255,0.65)' }}>{row.starter}</td>
                  <td style={{ padding: '1rem 1.5rem', color: 'rgba(255,255,255,0.65)' }}>{row.pro}</td>
                  <td style={{ padding: '1rem 1.5rem', color: 'rgba(255,255,255,0.65)' }}>{row.premium}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual UPI QR Code Checkout Modal */}
      {selectedPlan && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(5, 10, 20, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div
            style={{
              background: '#0d1f3d',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '2rem',
              width: '100%',
              maxWidth: '460px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
              color: 'white',
              position: 'relative'
            }}
          >
            {/* Modal Header */}
            <div style={{
              background: '#0a1628',
              padding: '1.5rem 2rem',
              borderBottom: '1px solid rgba(255,255,255,0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Building2 size={20} color="#68abff" />
                <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>PGable Manual Checkout</span>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', fontSize: '1.25rem', padding: '0.2rem' }}
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '2rem', maxHeight: '80vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', background: 'rgba(255,255,255,0.03)', padding: '1rem 1.25rem', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', fontWeight: 700 }}>Subscription Upgrade</p>
                  <p style={{ fontWeight: 800, color: 'white', marginTop: '0.1rem' }}>{selectedPlan.name}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontWeight: 800, fontSize: '1.25rem', color: '#68abff' }}>₹{selectedPlan.price}</p>
                  <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)' }}>per month</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                
                {/* QR Code Section */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                    1. Scan UPI QR Code
                  </p>
                  
                  {/* Glowing QR Scanner Frame */}
                  <div style={{
                    position: 'relative',
                    padding: '1rem',
                    background: 'white',
                    borderRadius: '1.25rem',
                    boxShadow: '0 0 20px rgba(104,171,255,0.2)',
                    marginBottom: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '210px',
                    height: '210px',
                  }}>
                    {/* Corner Borders */}
                    <div style={{ position: 'absolute', top: '10px', left: '10px', width: '20px', height: '20px', borderTop: '4px solid #0060ad', borderLeft: '4px solid #0060ad' }} />
                    <div style={{ position: 'absolute', top: '10px', right: '10px', width: '20px', height: '20px', borderTop: '4px solid #0060ad', borderRight: '4px solid #0060ad' }} />
                    <div style={{ position: 'absolute', bottom: '10px', left: '10px', width: '20px', height: '20px', borderBottom: '4px solid #0060ad', borderLeft: '4px solid #0060ad' }} />
                    <div style={{ position: 'absolute', bottom: '10px', right: '10px', width: '20px', height: '20px', borderBottom: '4px solid #0060ad', borderRight: '4px solid #0060ad' }} />
                    
                    {/* QR Image */}
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`upi://pay?pa=9060436992@ybl&pn=${encodeURIComponent('RAUNAK KUMAR')}&am=${selectedPlan.price}&cu=INR`)}`} 
                      alt="UPI QR Code" 
                      style={{ width: '170px', height: '170px', objectFit: 'contain' }}
                    />
                    
                    {/* Animated Scanning Line */}
                    <div style={{
                      position: 'absolute',
                      left: '20px',
                      right: '20px',
                      height: '2px',
                      background: 'linear-gradient(90deg, transparent, #0060ad, transparent)',
                      boxShadow: '0 0 8px #0060ad',
                      animation: 'scan 2.5s infinite linear',
                    }} />
                  </div>

                  <style jsx global>{`
                    @keyframes scan {
                      0% { top: 20px; }
                      50% { top: 190px; }
                      100% { top: 20px; }
                    }
                  `}</style>

                  {/* Auto-filled text indicator */}
                  <p style={{ fontSize: '0.75rem', color: '#68abff', fontWeight: 600, textAlign: 'center', margin: '0.5rem 0 0.25rem' }}>
                    Amount auto-filled based on selected plan.
                  </p>

                  {/* Instruction Text */}
                  <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.6)', fontWeight: 600, textAlign: 'center', margin: '0.25rem 0 1rem', maxWidth: '280px' }}>
                    “After payment upload screenshot and enter UTR for verification.”
                  </p>

                  {/* UPI Details Below QR */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: '0.75rem',
                    padding: '0.75rem 1rem',
                    width: '100%',
                    boxSizing: 'border-box',
                    border: '1px solid rgba(255,255,255,0.05)',
                    marginBottom: '0.75rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>Payee Name:</span>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'white' }}>RAUNAK KUMAR</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>UPI ID:</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                         <code style={{ fontSize: '0.8rem', fontWeight: 700, color: '#68abff' }}>9060436992@ybl</code>
                         <button 
                           type="button"
                           onClick={handleCopyUPI} 
                           style={{
                             border: 'none', 
                             background: 'rgba(255,255,255,0.05)', 
                             padding: '0.2rem 0.4rem', 
                             borderRadius: '4px', 
                             cursor: 'pointer',
                             display: 'flex',
                             color: '#68abff'
                           }}
                         >
                           {copied ? <Check size={12} style={{ color: '#10b981' }} /> : <Copy size={12} />}
                         </button>
                      </div>
                    </div>
                  </div>

                  {/* UPI Logos */}
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', opacity: 0.8, marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' }}>Accepted Apps:</span>
                    <span style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontWeight: 600 }}>GPay</span>
                    <span style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontWeight: 600 }}>PhonePe</span>
                    <span style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontWeight: 600 }}>Paytm</span>
                    <span style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontWeight: 600 }}>BHIM</span>
                  </div>

                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', textAlign: 'center', margin: '0.25rem 0' }}>
                    Pay exactly <strong style={{ color: 'white' }}>₹{selectedPlan.price}</strong> using any UPI app.
                  </p>
                </div>

                <hr style={{ border: 'none', height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0.25rem 0' }} />

                {/* Upload Screenshot */}
                <div>
                  <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                    2. Upload Payment Screenshot
                  </p>
                  
                  {!screenshotFile ? (
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        border: '2px dashed rgba(255, 255, 255, 0.15)',
                        background: 'rgba(255,255,255,0.02)',
                        borderRadius: '0.875rem',
                        padding: '1.5rem',
                        textAlign: 'center',
                        cursor: 'pointer',
                        transition: 'all 200ms ease'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.borderColor = '#68abff'}
                      onMouseOut={(e) => e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)'}
                    >
                      <Upload size={24} style={{ color: '#68abff', margin: '0 auto 0.5rem' }} />
                      <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>
                        Click to upload screenshot
                      </p>
                      <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.25rem' }}>
                        Supports JPG, PNG, PDF formats
                      </p>
                    </div>
                  ) : (
                    <div style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      borderRadius: '0.875rem',
                      padding: '0.75rem 1rem',
                      border: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem'
                    }}>
                      {screenshotPreview === 'pdf' ? (
                        <FileText size={28} style={{ color: '#ef4444' }} />
                      ) : (
                        <img 
                          src={screenshotPreview} 
                          alt="Screenshot Thumbnail" 
                          style={{ width: '40px', height: '40px', borderRadius: '0.375rem', objectFit: 'cover' }}
                        />
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {screenshotFile.name}
                        </span>
                        <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)' }}>
                          {(screenshotFile.size / (1024 * 1024)).toFixed(2)} MB
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setScreenshotFile(null);
                          setScreenshotPreview('');
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'rgba(255,255,255,0.4)',
                          cursor: 'pointer',
                          padding: '0.25rem'
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                  
                  <input 
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/jpeg,image/png,application/pdf"
                    style={{ display: 'none' }}
                  />
                </div>

                {/* UTR / Txn ID Input */}
                <div>
                  <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                    3. Enter UPI Transaction ID / UTR
                  </p>
                  <input
                    type="text"
                    placeholder="Enter 12-digit UTR or Txn ID"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '0.75rem',
                      padding: '0.75rem 1rem',
                      color: 'white',
                      fontSize: '0.85rem',
                      width: '100%',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.35rem' }}>
                    Please enter the correct UTR to avoid verification rejection.
                  </p>
                </div>
              </div>

              {/* Owner note */}
              <div style={{ 
                background: 'rgba(104,171,255,0.05)', 
                border: '1px solid rgba(104,171,255,0.1)', 
                borderRadius: '0.75rem', 
                padding: '0.75rem 1rem', 
                marginBottom: '1.5rem' 
              }}>
                <p style={{ fontSize: '0.7rem', color: '#68abff', margin: 0, lineHeight: 1.4, fontWeight: 600 }}>
                  ⚠️ Owner Note: Subscription activates after payment verification. Re-check the details before submitting.
                </p>
              </div>

              {/* Checkout Button */}
              <button
                onClick={handleCheckout}
                disabled={loading !== null}
                style={{
                  width: '100%',
                  padding: '1rem',
                  borderRadius: '1rem',
                  background: 'linear-gradient(135deg, #0060ad, #68abff)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '1rem',
                  cursor: loading !== null ? 'not-allowed' : 'pointer',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 10px 20px rgba(0,96,173,0.3)',
                  transition: 'all 200ms ease'
                }}
              >
                {loading !== null ? (
                  <>
                    <Loader2 className="animate-spin" size={18} /> Submitting Request...
                  </>
                ) : (
                  <>
                    <Shield size={18} /> I Have Paid
                  </>
                )}
              </button>
              
              <p style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)', marginTop: '1rem', textAlign: 'center' }}>
                <Shield size={12} /> Secure 128-bit SSL Payment Gateway processing
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
