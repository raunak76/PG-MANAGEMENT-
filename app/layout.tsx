import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { Toaster } from 'sonner';
import './globals.css';

export const metadata: Metadata = {
  title: 'PGable — Smart PG Management System',
  description:
    'Premium PG & Hostel Management Platform. Manage rooms, payments, complaints and mess schedules with ease.',
  keywords: ['PG management', 'hostel management', 'room booking', 'student accommodation'],
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PGable',
  },
  openGraph: {
    title: 'PGable — Smart PG Management System',
    description: 'Premium PG & Hostel Management Platform',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ClerkProvider>
          {children}
          <Toaster
            position="top-right"
            richColors
            toastOptions={{
              style: {
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                borderRadius: '1rem',
              },
            }}
          />
        </ClerkProvider>
      </body>
    </html>
  );
}
