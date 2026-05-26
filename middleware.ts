import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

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
