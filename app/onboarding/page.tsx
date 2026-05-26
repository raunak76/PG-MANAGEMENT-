import { getDbUser } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function OnboardingPage() {
  // Try to sync the user immediately
  const user = await getDbUser();
  if (user) {
    if (user.role === 'admin') redirect('/admin');
    redirect('/student');
  } else {
    redirect('/sign-in');
  }

  // The below code won't be reached due to redirects, 
  // but we can keep the JSX in case we want to show it while it loads 
  // (Next.js server components don't stream UI until suspense boundaries, 
  // so this will just delay the page transition).
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a1628, #0d2855)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: '1.5rem',
      color: 'white',
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    }}>
      <div style={{ width: 52, height: 52, borderRadius: '1rem', background: 'linear-gradient(135deg, #0060ad, #68abff)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 24px rgba(0,96,173,0.4)' }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
      </div>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>Setting up your account...</h1>
        <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.9rem' }}>We're syncing your profile. This will take just a moment.</p>
      </div>
      <div style={{ display: 'flex', gap: '0.4rem' }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: '#68abff', opacity: 0.7, animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite` }} />
        ))}
      </div>
      <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.3)' }}>Please refresh in a few seconds if this persists.</p>
    </div>
  );
}
