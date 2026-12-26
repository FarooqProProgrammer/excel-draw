import { SignIn, SignUp } from '@clerk/react';
import { Link } from 'react-router';
import { Status } from '../components/Status';
import { cloudConfigured } from '../config/env';

function AuthPage({ mode }: { mode: 'in' | 'up' }) {
  if (!cloudConfigured) {
    return (
      <Status title="Accounts are not set up yet">
        <p>Add the values listed in .env.example to .env.local, then restart.</p>
        <Link to="/draw" className="underline text-[var(--color-accent)]">Draw without an account</Link>
      </Status>
    );
  }
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-4 p-4">
      <Link to="/" className="font-semibold">ExcelDraw</Link>
      {mode === 'in' ? (
        <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl="/dashboard" />
      ) : (
        <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" />
      )}
    </main>
  );
}

export const SignInPage = () => <AuthPage mode="in" />;
export const SignUpPage = () => <AuthPage mode="up" />;
