/* Hallmark · component: auth-modal · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled · loading · error
 * contrast: pass (48)
 */
import React, { useState } from 'react';
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  signInAnonymously,
  GoogleAuthProvider
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../config/firebase';
import { setGoogleDriveToken } from '../services/googleDriveService';
import type { UserProfile } from '../types/drawing';
import { X, LogIn, LogOut, UserPlus, Cloud, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onAuthSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ 
  isOpen, 
  onClose, 
  user,
  onAuthSuccess 
}) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    if (!auth || !isFirebaseConfigured) {
      setError('Firebase configuration is missing.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setGoogleDriveToken(credential.accessToken);
      }
      if (onAuthSuccess) onAuthSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !isFirebaseConfigured) {
      setError('Firebase configuration is missing.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      if (onAuthSuccess) onAuthSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    if (auth && isFirebaseConfigured) {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.warn('Guest sign-in error:', err);
      }
    }
    onClose();
  };

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
      setGoogleDriveToken(null);
    }
    onClose();
  };

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--color-ink)]/30 backdrop-blur-xs select-none"
    >
      <div className="w-full max-w-md bg-[var(--color-card)] rounded-2xl shadow-popover border border-[var(--color-rule)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-rule)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--color-paper-2)] text-[var(--color-ink)]">
              <ShieldCheck className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 id="auth-modal-title" className="font-semibold text-[var(--color-ink)] text-sm tracking-tight">
                Account & Cloud Sync
              </h3>
              <p className="text-[11px] text-[var(--color-muted)]">Save sketches to Firebase and Google Drive</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hallmark-btn-subtle"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          {user && !user.isAnonymous ? (
            /* Signed In User Profile */
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3.5 bg-[var(--color-paper-2)] rounded-xl border border-[var(--color-rule)]">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[var(--color-card)] border border-[var(--color-rule)] text-[var(--color-ink)] flex items-center justify-center font-bold text-sm">
                    {user.displayName ? user.displayName[0].toUpperCase() : 'U'}
                  </div>
                )}
                <div>
                  <div className="font-semibold text-xs text-[var(--color-ink)]">
                    {user.displayName || 'Google User'}
                  </div>
                  <div className="text-[11px] text-[var(--color-muted)]">{user.email}</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-success)] mt-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Firebase & Drive Synced
                  </div>
                </div>
              </div>

              <button
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-[var(--color-rule)] text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] font-medium text-xs transition"
              >
                <LogOut className="w-3.5 h-3.5" /> 
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            /* Sign In / Sign Up Form */
            <div className="space-y-3.5">
              <div className="p-3 bg-[var(--color-paper-2)] rounded-xl border border-[var(--color-rule)] text-xs text-[var(--color-neutral)] flex items-start gap-2.5">
                <Cloud className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  Sign in with Google to enable automatic cloud backup and sync your sketches directly with your personal Google Drive account.
                </p>
              </div>

              {/* Google Sign In Button */}
              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-[var(--color-card)] hover:bg-[var(--color-paper-2)] text-[var(--color-ink)] font-semibold text-xs rounded-xl border border-[var(--color-rule)] shadow-xs transition"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent)]" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px bg-[var(--color-rule)] flex-1" />
                <span className="text-[10px] text-[var(--color-muted)] font-mono uppercase tracking-wider">or email</span>
                <div className="h-px bg-[var(--color-rule)] flex-1" />
              </div>

              {/* Email & Password Form */}
              <form onSubmit={handleEmailAuth} className="space-y-2">
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[var(--color-card)] border border-[var(--color-rule)] rounded-xl text-xs text-[var(--color-ink)] outline-none focus:ring-1 focus:ring-[var(--color-focus)] transition"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[var(--color-card)] border border-[var(--color-rule)] rounded-xl text-xs text-[var(--color-ink)] outline-none focus:ring-1 focus:ring-[var(--color-focus)] transition"
                />

                {error && (
                  <div className="p-2 bg-[var(--color-danger-bg)] text-[var(--color-danger)] rounded-lg text-[11px] font-medium">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 hallmark-btn-primary rounded-xl text-xs font-semibold shadow-xs"
                >
                  {isSignUp ? <UserPlus className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
                  <span>{isSignUp ? 'Create Account' : 'Sign In with Email'}</span>
                </button>
              </form>

              <div className="flex items-center justify-between text-xs text-[var(--color-muted)] pt-1">
                <button
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="hover:underline text-[var(--color-accent)] font-medium text-[11px]"
                >
                  {isSignUp ? 'Already have an account? Sign In' : 'New here? Create account'}
                </button>
                <button
                  type="button"
                  onClick={handleAnonymousSignIn}
                  className="hover:underline text-[var(--color-neutral)] text-[11px]"
                >
                  Continue as Guest
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
