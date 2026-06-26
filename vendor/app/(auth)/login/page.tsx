'use client';

import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Mail } from 'lucide-react';
import { getVendorLoginEmailFormatError } from '@/lib/authEmailValidation';
import { collapseMultipleSpaces } from '@/lib/collapseMultipleSpaces';
import { isVendorPartnerInactiveLoginMessage } from '@/lib/vendorPartnerLogin';
import { AuthLayout } from '@/components/auth/auth-layout';
import { AuthModeTabs } from '@/components/auth/auth-mode-tabs';
import { AuthFieldLabel, AuthTextInput } from '@/components/auth/auth-field';
import {
  AuthFieldError,
  AuthLegalNote,
  AuthPasswordInput,
  AuthSubmitButton,
} from '@/components/auth/auth-form-primitives';

interface LoginForm {
  email: string;
  password: string;
}

const VENDOR_EMAIL_NOT_REGISTERED = 'Email not registered';
const VENDOR_ACCESS_DENIED_MESSAGE = 'Access denied. Contact admin';

/** `error` field from login JSON (e.g. `"Unauthorized"`). */
function vendorLoginApiErrorCode(error: unknown): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data == null || typeof data !== 'object' || Array.isArray(data)) return '';
  const err = (data as Record<string, unknown>).error;
  return typeof err === 'string' ? err.trim() : '';
}

/** Account exists but login is blocked — not a wrong-password case. */
function isVendorLoginInvalidCredentials(error: unknown): boolean {
  const apiMessage = vendorLoginApiMessageOnly(error);
  if (/invalid\s+credentials/i.test(apiMessage)) return true;
  const rawMessage = vendorLoginErrorBodyText(error);
  return /invalid\s+password|incorrect\s+password|wrong\s+password|password\s+is\s+invalid|password\s+incorrect/i.test(
    rawMessage
  );
}

/** Account exists but login is blocked — not a wrong-password case. */
function isVendorLoginAccessDenied(error: unknown, rawMessage: string): boolean {
  if (isVendorLoginInvalidCredentials(error)) return false;

  const apiError = vendorLoginApiErrorCode(error);
  if (/^unauthorized$/i.test(apiError)) return true;
  if (/^forbidden$/i.test(apiError)) return true;

  const t = rawMessage.trim();
  if (!t) return false;
  if (
    t.includes('Vendor portal access is not available') ||
    t.includes('Your organization must be active') ||
    t === 'Admin approval is pending' ||
    t === 'Access restricted temporarily, contact admin'
  ) {
    return true;
  }
  if (/access\s+denied|portal\s+access\s+is\s+not\s+available|account\s+is\s+inactive|account\s+disabled|not\s+allowed\s+to\s+login|allows\s+only\s+vendor\s+or\s+partner/i.test(t)) {
    return true;
  }
  if (isVendorPartnerInactiveLoginMessage(t)) return true;
  return false;
}

/** Message + error fields from JSON body, else thrown Error.message (e.g. AuthContext). */
function vendorLoginErrorBodyText(error: unknown): string {
  const e = error as { response?: { data?: unknown }; message?: string };
  const data = e?.response?.data;
  const chunks: string[] = [];
  if (data != null && typeof data === 'object' && !Array.isArray(data)) {
    const o = data as Record<string, unknown>;
    const m = o.message;
    if (typeof m === 'string' && m.trim()) chunks.push(m.trim());
    else if (Array.isArray(m)) chunks.push(m.map(String).filter(Boolean).join(', '));
    if (typeof o.error === 'string' && o.error.trim()) chunks.push(o.error.trim());
    if (o.code != null && String(o.code).trim()) chunks.push(String(o.code).trim());
  }
  const joined = chunks.join(' ').trim();
  if (joined) return joined;
  return String(e?.message ?? '').trim();
}

/** Primary `message` from login error JSON (ignores `error: Unauthorized` noise). */
function vendorLoginApiMessageOnly(error: unknown): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data == null || typeof data !== 'object' || Array.isArray(data)) return '';
  const m = (data as Record<string, unknown>).message;
  if (typeof m === 'string' && m.trim()) return m.trim();
  if (Array.isArray(m)) return m.map(String).filter(Boolean).join(', ').trim();
  return '';
}

/** True when the API clearly says this email/account is not in the system — not wrong password / generic auth errors. */
function isVendorLoginEmailNotRegistered(status: number, text: string): boolean {
  const t = text.trim();
  if (!t) return false;

  if (
    t.includes('Vendor portal access is not available') ||
    t.includes('Your organization must be active')
  ) {
    return false;
  }

  /** API message like "Email not registered" — must win over appended `error: Unauthorized`. */
  if (/email\s+not\s+registered|email\s+is\s+not\s+registered/i.test(t)) {
    return true;
  }

  /** Wrong password, bad credentials, or combined login errors — must not show as "email not registered". */
  if (
    /invalid\s+password|incorrect\s+password|wrong\s+password|password\s+is\s+invalid|password\s+incorrect|bad\s+password/i.test(
      t
    )
  ) {
    return false;
  }
  if (
    /invalid\s+email\s+or\s+password|incorrect\s+email\s+or\s+password|invalid\s+credentials|incorrect\s+credentials|authentication\s+failed|unauthorized|forbidden|access\s+denied/i.test(
      t
    )
  ) {
    return false;
  }
  if (/password/i.test(t) && /invalid|incorrect|wrong|mismatch|bad/i.test(t)) {
    return false;
  }
  if (/credential/i.test(t)) {
    return false;
  }

  const explicitNotFound =
    /user\s+not\s+found|email\s+not\s+found|no\s+account|email\s+does\s+not\s+exist|unknown\s+user|account\s+not\s+found|email\s+not\s+registered|email\s+is\s+not\s+registered|no\s+user|could\s+not\s+find\s+user|vendor\s+not\s+found|manufacturer\s+not\s+found|USER_NOT_FOUND|EMAIL_NOT_FOUND|ACCOUNT_NOT_FOUND|VENDOR_NOT_FOUND/i.test(
      t
    );
  if (explicitNotFound) return true;

  if (/\bnot\s+registered\b/i.test(t) && !/password|credential/i.test(t)) {
    return true;
  }

  if (
    /\bemail\b/i.test(t) &&
    /\b(not\s+found|not\s+registered|does\s+not\s+exist|unknown|no\s+such)\b/i.test(t) &&
    !/password|credential/i.test(t)
  ) {
    return true;
  }

  /** Some stacks return 404 only for missing user — require wording, not status alone. */
  if (status === 404 && /not\s+found|does\s+not\s+exist|unknown|no\s+such|not\s+registered/i.test(t)) {
    return true;
  }

  return false;
}

function LoginContent() {
  const { login } = useAuth();
  const searchParams = useSearchParams();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ mode: 'onChange' });

  const formLocked = isSubmitting;

  const onSubmit = async (data: LoginForm) => {
    try {
      clearErrors('password');
      clearErrors('email');
      const redirect = searchParams.get('redirect') || '/dashboard';
      await login(data.email, data.password, undefined, redirect);
      toast.success('Login successful');
    } catch (error: any) {
      const rawMessage = vendorLoginErrorBodyText(error);
      const apiMessage = vendorLoginApiMessageOnly(error);
      const status = Number(error?.response?.status) || 0;

      if (
        isVendorLoginInvalidCredentials(error) &&
        (status === 401 || status === 403 || status === 0)
      ) {
        setError('password', {
          type: 'server',
          message: /invalid\s+credentials/i.test(apiMessage) ? 'Invalid credentials' : 'Invalid password',
        });
        return;
      }

      if (isVendorLoginAccessDenied(error, rawMessage)) {
        setError('password', {
          type: 'server',
          message: isVendorPartnerInactiveLoginMessage(rawMessage)
            ? rawMessage
            : VENDOR_ACCESS_DENIED_MESSAGE,
        });
        return;
      }
      if (/not verified|verify|verification|otp/i.test(rawMessage)) {
        setError('password', {
          type: 'server',
          message: rawMessage || 'Your account is not verified yet.',
        });
        return;
      }
      if (
        /email\s+not\s+registered|email\s+is\s+not\s+registered/i.test(apiMessage) ||
        isVendorLoginEmailNotRegistered(status, rawMessage)
      ) {
        clearErrors('password');
        setError('email', { type: 'server', message: VENDOR_EMAIL_NOT_REGISTERED });
        return;
      }
      const isWrongPassword401 =
        (status === 401 || status === 403) &&
        (/invalid\s+password|incorrect\s+password|wrong\s+password|password\s+is\s+invalid|password\s+incorrect/i.test(
          rawMessage
        ) ||
          /invalid\s+credentials/i.test(apiMessage));
      if (isWrongPassword401) {
        setError('password', { type: 'server', message: 'Invalid password' });
        return;
      }
      toast.error(
        typeof error?.response?.data?.message === 'string'
          ? error.response.data.message
          : rawMessage || 'Login failed'
      );
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Sign in to GreenPro"
      description="Access your vendor dashboard to manage certifications, registrations, payments, and team members in one secure portal."
    >
      <AuthModeTabs disabled={formLocked} />
      <h2 className="text-2xl font-bold tracking-tight text-[var(--auth-foreground)]">Sign in</h2>
      <p className="mt-1 text-sm text-[var(--auth-muted-foreground)]">
        Enter your credentials to continue to the vendor portal.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" aria-busy={formLocked}>
        <div className="space-y-1.5">
          <AuthFieldLabel htmlFor="email" required>
            Email Address
          </AuthFieldLabel>
          <AuthTextInput
            id="email"
            type="text"
            inputMode="email"
            icon={Mail}
            autoComplete="email"
            placeholder="Enter your email"
            disabled={formLocked}
            hasError={Boolean(errors.email)}
            {...register('email', {
              validate: (v) => {
                const err = getVendorLoginEmailFormatError(v);
                return err === undefined ? true : err;
              },
              onChange: (e) => {
                const el = e.target as HTMLInputElement;
                const next = collapseMultipleSpaces(el.value);
                if (next !== el.value) el.value = next;
                clearErrors('email');
                void trigger('email');
              },
            })}
          />
          <AuthFieldError message={errors.email?.message} />
        </div>

        <div className="space-y-1.5">
          <AuthFieldLabel htmlFor="password" required>
            Password
          </AuthFieldLabel>
          <AuthPasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter password"
            disabled={formLocked}
            hasError={Boolean(errors.password)}
            {...register('password', {
              required: 'Password is required',
              onChange: (e) => {
                const el = e.target as HTMLInputElement;
                const next = collapseMultipleSpaces(el.value);
                if (next !== el.value) el.value = next;
                clearErrors('password');
              },
            })}
          />
          <AuthFieldError message={errors.password?.message} />
        </div>

        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            tabIndex={formLocked ? -1 : 0}
            aria-disabled={formLocked}
            onClick={(e) => {
              if (formLocked) e.preventDefault();
            }}
            className={`text-sm font-medium text-[var(--auth-primary)] transition-colors hover:underline ${
              formLocked ? 'pointer-events-none opacity-50 cursor-not-allowed' : ''
            }`}
          >
            Forgot password?
          </Link>
        </div>

        <AuthSubmitButton loading={formLocked}>
          {formLocked ? 'Signing in…' : 'Sign in'}
        </AuthSubmitButton>
        <AuthLegalNote />
      </form>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="auth-page-bg flex min-h-dvh items-center justify-center bg-[radial-gradient(ellipse_at_top_left,#f0fdf4,#fafafa_45%,#ffffff)]" />
      }
    >
      <LoginContent />
    </Suspense>
  );
}
