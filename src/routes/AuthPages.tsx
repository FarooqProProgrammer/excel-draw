import { SignIn, SignUp } from '@clerk/react';
import { Link } from 'react-router';
import { Wordmark } from '../components/Wordmark';
import { cloudConfigured } from '../config/env';
import { boardImage } from '../lib/board';
import { templates } from '../templates';

const art = boardImage(templates[0].build());

function AuthPage({ mode }: { mode: 'in' | 'up' }) {
  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      <aside className="hidden lg:flex flex-col justify-between gap-8 p-12 bg-[var(--color-paper-2)]">
        <Wordmark />
        <div className="canvas-surface dot-grid rounded-2xl border border-[var(--color-rule)] p-8">
          <img src={art} alt="A sample flowchart" className="w-full max-h-[52vh] object-contain" />
        </div>
        <p className="text-2xl font-bold tracking-tight max-w-md">Keep your drawings in your account and open them on any device.</p>
      </aside>
      <main className="flex flex-col items-center justify-center gap-6 p-5">
        <div className="lg:hidden"><Wordmark /></div>
        {!cloudConfigured ? (
          <div className="text-center">
            <h1 className="text-xl font-bold">Sign-in is not available yet</h1>
            <p className="mt-2 text-[var(--color-neutral)]">You can still draw. Your work is saved in this browser.</p>
          </div>
        ) : mode === 'in' ? (
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl="/dashboard" />
        ) : (
          <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" />
        )}
        <Link to="/draw" className="link text-sm">Draw without an account</Link>
      </main>
    </div>
  );
}

export const SignInPage = () => <AuthPage mode="in" />;
export const SignUpPage = () => <AuthPage mode="up" />;
