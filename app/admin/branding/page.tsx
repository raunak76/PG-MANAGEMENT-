'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  Sparkles, Palette, ShieldAlert, UploadCloud, Info, 
  Building2, Monitor, Smartphone, Check, Loader2, Image as ImageIcon
} from 'lucide-react';
import { SubscriptionLock } from '@/components/admin/SubscriptionLock';
import { toast } from 'sonner';

export default function AdminBrandingPage() {
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [pgName, setPgName] = useState('');
  const [pgLogoUrl, setPgLogoUrl] = useState('');

  // Tab preview option (Desktop vs Mobile mockups)
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    fetchBranding();
  }, []);

  async function fetchBranding() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/branding');
      if (res.status === 403) {
        setIsLocked(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setPgName(data.pgName || '');
        setPgLogoUrl(data.pgLogoUrl || '');
      } else {
        toast.error('Failed to retrieve branding settings.');
      }
    } catch (err) {
      toast.error('Connection failed loading branding details.');
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch('/api/admin/branding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pgName, pgLogoUrl }),
      });

      if (res.ok) {
        const data = await res.json();
        setPgName(data.pgName);
        setPgLogoUrl(data.pgLogoUrl);
        toast.success('Custom Branding parameters updated successfully! Dues templates, portal login logos, and receipts updated.');
      } else {
        toast.error('Failed to save branding details.');
      }
    } catch (err) {
      toast.error('Network error during save.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLocked) {
    return (
      <SubscriptionLock
        featureName="Custom White-Label Branding"
        requiredPlan="Premium Plan"
        description="White-label your PG portal. Upload custom logos, establish organization headers, and display tailored branding on student login pages and receipts."
      />
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: '#0060ad' }} />
        <p style={{ color: 'var(--on-surface-variant)', fontWeight: 500 }}>Retrieving white-label parameters...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1200px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Title Header Banner */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, background: 'linear-gradient(135deg, #fbbf24, #d97706)', color: '#111827', padding: '0.15rem 0.5rem', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.2' }}>
              <Sparkles size={10} /> Premium Branding
            </span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Palette size={32} style={{ color: '#0060ad' }} />
            White-Label Settings
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Configure your custom logo and organization name to be displayed across student dashboards and payment receipts.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* Left Column: Form Settings */}
        <Card style={{ padding: '1.75rem' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)', marginBottom: '1.25rem' }}>Identity Configuration</h3>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* PG Name input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Building2 size={16} style={{ color: '#0060ad' }} /> PG Name / Title
              </label>
              <input
                type="text"
                placeholder="e.g. Royal Heights Residency"
                className="form-input"
                value={pgName}
                onChange={(e) => setPgName(e.target.value)}
                required
              />
              <span style={{ fontSize: '0.7rem', color: 'var(--on-surface-variant)' }}>
                Replaces the "PGable" title text in the student login card, dashboards, and PDF invoice receipt headers.
              </span>
            </div>

            {/* Logo Link input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <ImageIcon size={16} style={{ color: '#0060ad' }} /> PG Logo Image URL
              </label>
              <input
                type="url"
                placeholder="e.g. https://example.com/logo.png"
                className="form-input"
                value={pgLogoUrl}
                onChange={(e) => setPgLogoUrl(e.target.value)}
              />
              <span style={{ fontSize: '0.7rem', color: 'var(--on-surface-variant)' }}>
                Enter the absolute web URL of your image logo (prefer SVG or high-res PNG). If left empty, default branding assets will be displayed.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
              <Info size={18} style={{ color: '#0060ad', flexShrink: 0, marginTop: '0.1rem' }} />
              <p style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.4 }}>
                White-label assets take effect instantly across active database connections. Ensure your hosted assets use SSL endpoints (`https://`).
              </p>
            </div>

            <Button
              type="submit"
              disabled={isSaving}
              style={{
                background: 'linear-gradient(135deg, #0060ad, #007dd1)',
                color: 'white',
                fontWeight: 700,
                padding: '0.75rem',
                borderRadius: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                cursor: 'pointer',
                marginTop: '0.5rem'
              }}
            >
              {isSaving ? 'Updating database parameters...' : 'Apply White-Label Settings'}
            </Button>

          </form>
        </Card>

        {/* Right Column: Live Mockup Simulator */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--on-surface)' }}>Interactive Live Preview Mockup</h3>
            
            {/* Device Toggle */}
            <div style={{ display: 'flex', background: 'var(--surface-low)', padding: '0.2rem', borderRadius: '0.5rem', border: '1px solid var(--outline-variant)' }}>
              <button
                onClick={() => setPreviewDevice('desktop')}
                style={{
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  borderRadius: '4px',
                  border: 'none',
                  background: previewDevice === 'desktop' ? 'var(--surface)' : 'transparent',
                  color: previewDevice === 'desktop' ? 'var(--primary)' : 'var(--on-surface-variant)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}
              >
                <Monitor size={12} /> Desktop
              </button>
              <button
                onClick={() => setPreviewDevice('mobile')}
                style={{
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  borderRadius: '4px',
                  border: 'none',
                  background: previewDevice === 'mobile' ? 'var(--surface)' : 'transparent',
                  color: previewDevice === 'mobile' ? 'var(--primary)' : 'var(--on-surface-variant)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}
              >
                <Smartphone size={12} /> PWA App
              </button>
            </div>
          </div>

          {/* Desktop Preview Frame */}
          {previewDevice === 'desktop' ? (
            <div style={{
              background: '#0f172a',
              borderRadius: '1.25rem',
              border: '4px solid #334155',
              height: '340px',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 12px 30px rgba(0,0,0,0.25)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Window Controls */}
              <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '1rem' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} />
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fbbf24' }} />
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
              </div>

              <div style={{ display: 'flex', flex: 1, gap: '1rem', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '8px', overflow: 'hidden', background: '#1e293b' }}>
                {/* Simulated Admin Sidebar */}
                <div style={{ width: '80px', background: '#0f172a', padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
                  
                  {/* PG Logo representation */}
                  <div style={{ width: 28, height: 28, borderRadius: '6px', background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {pgLogoUrl ? (
                      <img src={pgLogoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      <Building2 size={14} color="#0060ad" />
                    )}
                  </div>
                  
                  {[1, 2, 3].map(i => (
                    <div key={i} style={{ width: '100%', height: '14px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px' }} />
                  ))}
                </div>

                {/* Simulated Content Area */}
                <div style={{ flex: 1, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {/* Organization Title */}
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'white' }}>
                      {pgName || 'PGable Residence ERP'}
                    </span>
                    <span style={{ fontSize: '0.65rem', background: '#10b981', color: 'white', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600 }}>Active</span>
                  </div>

                  <div style={{ flex: 1, border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '1rem', background: '#131b2e' }}>
                    <div style={{ textAlign: 'center' }}>
                      {pgLogoUrl && (
                        <img src={pgLogoUrl} alt="Logo" style={{ height: '40px', objectFit: 'contain', marginBottom: '0.5rem', marginLeft: 'auto', marginRight: 'auto' }} />
                      )}
                      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'white' }}>Welcome to {pgName || 'Our Residency'}</h4>
                      <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.2rem' }}>Defaulters outreach logs, notifications, and portal enabled.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Mobile Device Frame */
            <div style={{
              background: '#0f172a',
              borderRadius: '2rem',
              border: '8px solid #334155',
              height: '340px',
              maxWidth: '240px',
              margin: '0 auto',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 12px 30px rgba(0,0,0,0.25)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Speaker representation */}
              <div style={{ width: 60, height: 8, background: '#334155', borderRadius: '4px', margin: '0 auto 0.75rem' }} />

              <div style={{ flex: 1, background: '#ffffff', borderRadius: '1rem', padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px solid #e2e8f0', color: '#1e293b', textAlign: 'center' }}>
                
                {/* Logo */}
                <div style={{ width: 44, height: 44, borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: '0.75rem' }}>
                  {pgLogoUrl ? (
                    <img src={pgLogoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  ) : (
                    <Building2 size={20} color="#0060ad" />
                  )}
                </div>

                {/* PG Name */}
                <h4 style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0f172a' }}>
                  {pgName || 'PGable Smart ERP'}
                </h4>
                
                <p style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '0.25rem', marginBottom: '1rem' }}>
                  Install mobile PWA portal to access your hostel room pass & bills.
                </p>

                {/* Form Simulation */}
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div style={{ height: 20, background: '#f1f5f9', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
                  <div style={{ height: 20, background: '#0060ad', borderRadius: '4px', color: 'white', fontSize: '0.6rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    Sign In to Portal
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
