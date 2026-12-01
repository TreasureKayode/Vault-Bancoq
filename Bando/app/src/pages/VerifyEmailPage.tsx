/**
 * Verify Email Page
 *
 * Shown after sign-up (and when an unverified user tries to log in).
 * The user enters the 6-digit code from their verification email.
 * A correct code logs them straight in.
 *
 * The email address is passed in the URL (?email=...) so a page refresh
 * doesn't lose it. `?resend=1` sends a fresh code on arrival (used when
 * coming from the login page, since no code was sent at that point).
 */

import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { MailCheck, Inbox, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '../components/ui/input-otp';

/** Must match "Email OTP length" in Supabase → Authentication → Sign In / Providers → Email */
const CODE_LENGTH = 6;
/** Must be at least Supabase's "Minimum interval per user" rate limit */
const RESEND_COOLDOWN_SECONDS = 60;

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { verifySignupCode, resendSignupCode, isAuthenticated } = useAuth();
  const { showSuccess, showError } = useToast();

  const email = searchParams.get('email')?.trim() ?? '';
  const shouldResendOnArrival = searchParams.get('resend') === '1';

  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(shouldResendOnArrival ? 0 : RESEND_COOLDOWN_SECONDS);
  const sentOnArrival = useRef(false);

  // Count down the resend timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleResend = async () => {
    if (!email || resending || cooldown > 0) return;
    setResending(true);
    setError(null);
    const { error } = await resendSignupCode(email);
    setResending(false);
    if (error) {
      showError(error.message || 'Could not send a new code. Please try again shortly.');
      return;
    }
    setCode('');
    setCooldown(RESEND_COOLDOWN_SECONDS);
    showSuccess(`A new code has been sent to ${email}.`);
  };

  // Coming from login: no code has been sent yet, so send one
  useEffect(() => {
    if (shouldResendOnArrival && email && !sentOnArrival.current) {
      sentOnArrival.current = true;
      handleResend();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVerify = async (value: string) => {
    if (value.length !== CODE_LENGTH || verifying) return;
    setVerifying(true);
    setError(null);
    const { error } = await verifySignupCode(email, value);
    setVerifying(false);
    if (error) {
      setError('That code is incorrect or has expired. Check the latest email, or request a new code.');
      setCode('');
      return;
    }
    showSuccess('Email verified. Welcome to Vault Banco!');
    navigate('/dashboard', { replace: true });
  };

  // No email to verify: send them to sign up. Already logged in: go to the app.
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  if (!email) return <Navigate to="/register" replace />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900 p-4">
      {/* Background Pattern */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -right-1/2 w-full h-full bg-emerald-500/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-1/2 -left-1/2 w-full h-full bg-blue-500/5 rounded-full blur-3xl" />
      </div>

      <Card className="w-full max-w-md relative z-10 shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center mb-4">
            <MailCheck className="w-7 h-7 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
            Check your email
          </CardTitle>
          <CardDescription>
            We sent a {CODE_LENGTH}-digit verification code to
            <span className="block mt-1 font-medium text-gray-900 dark:text-white break-all">{email}</span>
          </CardDescription>
        </CardHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleVerify(code);
          }}
        >
          <CardContent className="space-y-5">
            {/* What to do */}
            <ol className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li className="flex gap-2">
                <Inbox className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Open your email app and look for a message from <strong className="text-gray-900 dark:text-white">Vault Banco</strong>.
                </span>
              </li>
              <li className="flex gap-2">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-500" />
                <span>
                  Can't find it? Check your <strong className="text-gray-900 dark:text-white">Spam</strong> or{' '}
                  <strong className="text-gray-900 dark:text-white">Junk</strong> folder. If it's there, mark it as
                  "Not spam" so future emails reach your inbox.
                </span>
              </li>
            </ol>

            {/* Code input */}
            <div className="flex flex-col items-center gap-2">
              <InputOTP
                maxLength={CODE_LENGTH}
                value={code}
                onChange={(value) => {
                  const digits = value.replace(/\D/g, '');
                  setCode(digits);
                  if (error) setError(null);
                  if (digits.length === CODE_LENGTH) handleVerify(digits);
                }}
                inputMode="numeric"
                pattern="^[0-9]*$"
                autoFocus
                disabled={verifying}
                aria-label="Verification code"
              >
                <InputOTPGroup>
                  {Array.from({ length: CODE_LENGTH }, (_, i) => (
                    <InputOTPSlot
                      key={i}
                      index={i}
                      aria-invalid={!!error}
                      className="h-12 w-11 text-lg font-semibold"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {error && <p className="text-sm text-red-500 text-center" role="alert">{error}</p>}
            </div>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700"
              disabled={verifying || code.length !== CODE_LENGTH}
            >
              {verifying ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Verifying...
                </span>
              ) : (
                'Verify email'
              )}
            </Button>

            <p className="text-sm text-center text-gray-600 dark:text-gray-400">
              Didn't get a code?{' '}
              {cooldown > 0 ? (
                <span className="text-gray-500">Resend in {cooldown}s</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 font-medium disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend code'}
                </button>
              )}
            </p>

            <p className="text-xs text-center text-gray-500 dark:text-gray-500">
              Wrong email?{' '}
              <Link to="/register" className="text-emerald-600 hover:underline dark:text-emerald-400">
                Sign up again
              </Link>
              {' · '}
              Already verified?{' '}
              <Link to="/login" className="text-emerald-600 hover:underline dark:text-emerald-400">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

export default VerifyEmailPage;
