'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RedirectToStudentLogin() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/student-login');
  }, [router]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--surface)',
      fontFamily: 'system-ui, sans-serif',
      color: 'var(--on-surface-variant)'
    }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ marginBottom: '1rem', fontWeight: 600 }}>Redirecting you to the student portal...</p>
        <div style={{
          width: '24px',
          height: '24px',
          border: '3px solid var(--primary-light)',
          borderTopColor: 'transparent',
          borderRadius: '50%',
          display: 'inline-block',
          animation: 'spin 1s linear infinite'
        }} />
        <style jsx global>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
}
