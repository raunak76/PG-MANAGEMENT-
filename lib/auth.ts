import { auth, currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, students, type User } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import * as jose from 'jose';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'super-secret-jwt-key');

/**
 * Get the current user's role from the database.
 */
export async function getUserRole(): Promise<'admin' | 'student' | null> {
  const user = await getDbUser();
  if (user) return user.role as 'admin' | 'student';

  const student = await getStudentUser();
  if (student) return 'student';

  return null;
}

/**
 * Get the full user record from the database.
 */
export async function getDbUser() {
  // 1. Try Clerk auth first
  try {
    const { userId } = await auth();
    if (userId) {
      let user = await db.query.users.findFirst({
        where: eq(users.id, userId),
      });

      const clerkUser = await currentUser();
      const clerkRole = (clerkUser?.publicMetadata?.role as 'admin' | 'student') || 'admin';

      // If user doesn't exist in DB yet, try to fetch from Clerk and sync
      if (!user && clerkUser) {
        const syncedUser = await syncClerkUser(
          clerkUser.id,
          clerkUser.emailAddresses[0]?.emailAddress ?? 'no-email@example.com',
          `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || 'New User',
          clerkUser.imageUrl,
          clerkRole
        );
        user = await db.query.users.findFirst({
          where: eq(users.id, userId),
        }) ?? (syncedUser as User);
      } else if (user && clerkRole && user.role !== clerkRole) {
        // If role was updated in Clerk, sync to our DB
        await db.update(users).set({ role: clerkRole }).where(eq(users.id, userId));
        user.role = clerkRole;
      }

      if (user) return user;
    }
  } catch (error) {
    console.error('Clerk session check failed or skipped:', error);
  }

  // 2. Try custom auth
  const customUser = await getCustomAuthUser();
  if (customUser) {
    return customUser;
  }

  // 3. Fallback for development if no user is authenticated
  if (process.env.NODE_ENV === 'development') {
    return await db.query.users.findFirst({
      where: eq(users.id, 'mock-admin-id'),
    }) ?? null;
  }

  return null;
}

export async function getStudentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('student_session')?.value;
  if (!token) return null;

  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    if (payload.studentId) {
      const student = await db.query.students.findFirst({
        where: eq(students.id, payload.id as string),
        with: { room: true },
      });
      if (student && student.status === 'active') {
        return student;
      }
      return null;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Require admin role — redirect to /sign-in if not admin.
 */
export async function requireAdmin() {
  if (process.env.NODE_ENV === 'development') {
    const user = await getDbUser();
    if (user && user.role === 'admin') return user;
    const mockUser = await db.query.users.findFirst({
      where: eq(users.id, 'mock-admin-id'),
    });
    if (mockUser) return mockUser;
    return;
  }

  const user = await getDbUser();
  if (!user || user.role !== 'admin') {
    redirect('/sign-in');
  }
  return user;
}

/**
 * Require student role — redirect to custom student login if not authenticated.
 */
export async function requireStudent() {
  const student = await getStudentUser();
  if (!student) {
    redirect('/student-login');
  }
  return student;
}

/**
 * Sync Clerk user to Neon database (called from webhook).
 */
export async function syncClerkUser(
  clerkUserId: string,
  email: string,
  name: string,
  avatarUrl?: string,
  role: 'admin' | 'student' = 'admin'
) {
  try {
    let existing = await db.query.users.findFirst({
      where: eq(users.id, clerkUserId),
    });

    if (!existing) {
      const [newUser] = await db.insert(users).values({
        id: clerkUserId,
        email,
        name,
        role,
        avatarUrl,
      }).returning();
      
      existing = newUser;
    }

    return existing;
  } catch (error) {
    console.error('Error syncing user from Clerk:', error);
    return null;
  }
}

export const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || "YOUR_EMAIL";

export function isSuperAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
}

export function getPGUserRole(user: { role: string; email: string } | null | undefined): 'SUPER_ADMIN' | 'PG_OWNER' | 'STUDENT' | null {
  if (!user) return null;
  if (user.role === 'student') return 'STUDENT';
  if (user.role === 'admin') {
    return isSuperAdmin(user.email) ? 'SUPER_ADMIN' : 'PG_OWNER';
  }
  return null;
}

/**
 * Get current custom auth user (from JWT token) for PG owner signups.
 */
export async function getCustomAuthUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return null;

    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    if (payload.userId) {
      const user = await db.query.users.findFirst({
        where: eq(users.id, payload.userId as string),
      });
      if (user && user.authType === 'custom') {
        return user;
      }
    }
    return null;
  } catch (error) {
    console.error('Error verifying custom auth token:', error);
    return null;
  }
}

/**
 * Require admin (either Clerk or custom auth) - redirect if not authenticated.
 */
export async function requireAdminAuth() {
  await requireAdmin();
}

/**
 * Retrieve authenticated admin without redirecting (useful in API routes).
 */
export async function getAdminContext() {
  try {
    const user = await getDbUser();
    if (user && user.role === 'admin') {
      return user;
    }
  } catch (error) {
    console.error('Error in getAdminContext:', error);
  }
  return null;
}

