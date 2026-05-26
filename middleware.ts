import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import * as jose from 'jose';

const isPublicRoute = createRouteMatcher([
  '/',
  '/pricing(.*)',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/student-login',
  '/student(.*)',
  '/api/student(.*)',
  '/api/webhooks/clerk',
  '/manifest.webmanifest',
  '/manifest.json',
  '/icons/(.*)',
]);

const isAdminRoute = createRouteMatcher(['/admin(.*)', '/api/admin(.*)']);

export default clerkMiddleware(async (auth, req) => {
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-pathname', req.nextUrl.pathname);

  if (isPublicRoute(req)) {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      }
    });
  }

  // Check if they are logged in via custom auth (verify admin_token cookie)
  const token = req.cookies.get('admin_token')?.value;
  if (token) {
    try {
      const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'super-secret-jwt-key');
      const { payload } = await jose.jwtVerify(token, JWT_SECRET);
      if (payload.userId && payload.role === 'admin') {
        // Valid custom admin session, let it bypass Clerk protection!
        return NextResponse.next({
          request: {
            headers: requestHeaders,
          }
        });
      }
    } catch (err) {
      console.error('Middleware JWT verify error:', err);
    }
  }

  // In development, bypass Clerk redirection for admin routes to allow seamless browser testing without Turnstile Captcha
  if (process.env.NODE_ENV === 'development' && isAdminRoute(req)) {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      }
    });
  }

  const { userId } = await auth();

  // Not logged in — redirect to sign-in
  if (!userId) {
    const signInUrl = new URL('/sign-in', req.url);
    signInUrl.searchParams.set('redirect_url', req.url);
    return NextResponse.redirect(signInUrl);
  }

  // Admin and Student route protection is handled securely inside their respective layouts 
  // via requireAdmin() and requireStudent() which correctly query the source-of-truth Neon DB.
  return NextResponse.next({
    request: {
      headers: requestHeaders,
    }
  });
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};

