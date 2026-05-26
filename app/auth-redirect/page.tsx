import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { getDbUser, isSuperAdmin } from '@/lib/auth';

export default async function AuthRedirectPage() {
  const { userId } = await auth();

  if (!userId) redirect('/sign-in');

  // getDbUser automatically syncs the Clerk user to the DB if they don't exist
  const user = await getDbUser();

  if (!user) {
    redirect('/sign-in');
  }

  if (isSuperAdmin(user.email)) {
    redirect('/admin/super-admin');
  }

  // Only Admins use Clerk now!
  redirect('/admin');
}
