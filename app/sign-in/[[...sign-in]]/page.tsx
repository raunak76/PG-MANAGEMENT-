import SignInClient from './SignInClient';

export default async function SignInPage() {
  const isPublishableKeyPresent = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const isSecretKeyPresent = !!process.env.CLERK_SECRET_KEY;

  return (
    <SignInClient
      isPublishableKeyPresent={isPublishableKeyPresent}
      isSecretKeyPresent={isSecretKeyPresent}
    />
  );
}
