import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Mail,
} from 'lucide-react';
import {
  auth,
  isVerifiedAdminUser,
  sendAdminEmailVerification,
  sendAdminPasswordReset,
  signInWithAdminEmailPassword,
  signInWithAdminGoogle,
  signOutAdmin,
} from '../../firebase';

interface AdminLoginViewProps {
  onNavigate: (view: string, idOrSlug?: string) => void;
}

function getFriendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: string }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Authentication. Sign in with Google or enable Email/Password in the Firebase Console.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication settings.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and retry.';
    default:
      return 'Sign-in could not be completed. Please try again.';
  }
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onNavigate }) => {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (isVerifiedAdminUser(nextUser)) {
        onNavigate('admin');
      }
    });
    return () => unsub();
  }, [onNavigate]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Enter both your email address and password.');
      return;
    }
    setBusy(true);
    try {
      const signedIn = await signInWithAdminEmailPassword(email, password);
      if (isVerifiedAdminUser(signedIn)) {
        onNavigate('admin');
      } else if (!signedIn.emailVerified) {
        setInfoMsg('Please verify your email address before entering the Seller Center.');
      }
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      const signedIn = await signInWithAdminGoogle();
      if (isVerifiedAdminUser(signedIn)) {
        onNavigate('admin');
      }
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim()) {
      setErrorMsg('Enter your seller email address above first to receive a password reset link.');
      return;
    }
    setBusy(true);
    try {
      await sendAdminPasswordReset(email);
      setInfoMsg('If an account exists for that email address, a password reset link has been sent.');
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendVerification = async () => {
    if (!user) return;
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      await sendAdminEmailVerification(user);
      setInfoMsg('Verification email sent. After verifying, refresh or sign in again.');
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await user.reload();
      await user.getIdToken(true);
      const refreshed = auth.currentUser;
      setUser(refreshed);
      if (isVerifiedAdminUser(refreshed)) {
        onNavigate('admin');
      } else {
        setErrorMsg('Email verification status is not yet confirmed.');
      }
    } catch {
      setErrorMsg('Could not refresh account status. Please sign out and sign in again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await signOutAdmin();
    } finally {
      setBusy(false);
    }
  };

  const isSignedInNonAdmin = authReady && user && !isVerifiedAdminUser(user);

  return (
    <div className="min-h-screen bg-[#0F1115] flex flex-col">
      {/* Minimal Seller Center Top Bar */}
      <div className="border-b border-slate-800 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="text-lg font-sans-display font-bold tracking-[0.04em] text-white">
            ELITE <span className="text-[#E0313F]">FABRICS</span>
          </span>
          <span className="text-xs text-slate-500 border-l border-slate-700 pl-2.5 font-medium">
            Seller Center
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Storefront</span>
        </button>
      </div>

      {/* Login Card */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
          <div className="h-1.5 w-full bg-[#C81E2B]" aria-hidden="true" />
          <div className="p-7 sm:p-8 space-y-6">
            <div className="space-y-1.5 text-center">
              <div className="w-11 h-11 rounded-full bg-[#0F1115] text-white flex items-center justify-center mx-auto mb-2">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-serif-heading font-bold text-[#0F1115]">
                Seller Center Sign In
              </h1>
              <p className="text-xs text-slate-500">
                Authorized store administrator access only.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#C81E2B] shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="p-3.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-[#1E3A5F] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            {!authReady ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Checking authentication session...
              </div>
            ) : isSignedInNonAdmin ? (
              <div className="space-y-4">
                {!user.emailVerified ? (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 text-xs text-slate-700">
                    <p className="font-semibold text-[#0F1115]">
                      Email verification required
                    </p>
                    <p>
                      Your account must verify its email address before accessing catalog management controls.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleSendVerification}
                        className="px-3.5 py-2 bg-[#1E3A5F] hover:bg-[#0F1115] text-white font-semibold rounded-md cursor-pointer disabled:opacity-60"
                      >
                        Send Verification Email
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleRefreshVerification}
                        className="px-3.5 py-2 bg-white border border-slate-300 text-[#0F1115] font-semibold rounded-md hover:border-[#0F1115] cursor-pointer disabled:opacity-60"
                      >
                        I Verified — Refresh
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 space-y-1">
                    <p className="font-semibold">Access Restricted</p>
                    <p>This signed-in account does not have Seller Center permissions.</p>
                  </div>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOut}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-[#0F1115] hover:bg-[#C81E2B] text-white text-xs font-semibold uppercase tracking-wider rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <form onSubmit={handleEmailSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="seller-email"
                      className="block text-xs font-semibold text-[#0F1115]"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="seller-email"
                        type="email"
                        autoComplete="username"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seller@example.com"
                        className="w-full min-h-[44px] pl-9 pr-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#0F1115]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="seller-password"
                        className="block text-xs font-semibold text-[#0F1115]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={handlePasswordReset}
                        disabled={busy}
                        className="text-[11px] font-semibold text-[#1E3A5F] hover:text-[#C81E2B] cursor-pointer disabled:opacity-60"
                      >
                        Forgot / Reset Password?
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="seller-password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full min-h-[44px] pl-9 pr-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#0F1115]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[46px] px-4 py-2.5 bg-[#0F1115] hover:bg-[#C81E2B] text-white text-xs font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {busy ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>

                <div className="relative flex items-center justify-center">
                  <div className="border-t border-slate-200 w-full" />
                  <span className="bg-white px-3 text-[11px] uppercase tracking-wider text-slate-400 font-semibold absolute">
                    Or
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={busy}
                  className="gsi-material-button w-full"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">Continue with Google</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
