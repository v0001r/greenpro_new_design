'use client';

import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { authService } from '@/services/auth.service';
import { Mail } from 'lucide-react';
import Link from 'next/link';
import { getVendorLoginEmailFormatError } from '@/lib/authEmailValidation';
import { collapseMultipleSpaces } from '@/lib/collapseMultipleSpaces';

interface ForgotPasswordForm {
  email: string;
}

function collectForgotPasswordApiText(payload: unknown): string {
  if (payload == null) return '';
  if (typeof payload === 'string') return payload.trim();
  if (typeof payload !== 'object') return '';
  const o = payload as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof o.message === 'string') parts.push(o.message);
  if (typeof o.error === 'string') parts.push(o.error);
  if (o.data && typeof o.data === 'object') {
    const d = o.data as Record<string, unknown>;
    if (typeof d.message === 'string') parts.push(d.message);
    if (typeof d.error === 'string') parts.push(d.error);
  }
  return parts.join(' ').trim();
}

/** Backend text indicating this email is not registered (forgot-password). */
function isForgotPasswordUserNotRegisteredMessage(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (/invalid|incorrect|wrong|password|credential|rate|too many|temporarily/i.test(t)) return false;
  return /user\s+not\s+found|email\s+not\s+found|\bnot\s+registered\b|no\s+account|unknown\s+user|account\s+not\s+found|email\s+does\s+not\s+exist|no\s+user|vendor\s+not\s+found|user\s+does\s+not\s+exist|email\s+is\s+not\s+registered|email\s+not\s+registered|no\s+record|could\s+not\s+find/i.test(
    t
  );
}

export default function ForgotPasswordPage() {
  const {
    register,
    handleSubmit,
    trigger,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordForm>({ mode: 'onChange' });

  const formLocked = isSubmitting;

  const onSubmit = async (data: ForgotPasswordForm) => {
    try {
      const res = (await authService.forgotPassword(data)) as Record<string, unknown> | undefined;
      const combined = collectForgotPasswordApiText(res);
      const successFlag = res && typeof res === 'object' && 'success' in res ? res.success : undefined;

      if (successFlag === false || isForgotPasswordUserNotRegisteredMessage(combined)) {
        if (isForgotPasswordUserNotRegisteredMessage(combined)) {
          setError('email', { type: 'server', message: 'User not registered' });
        } else {
          setError('email', {
            type: 'server',
            message: combined || 'Unable to send reset link.',
          });
        }
        requestAnimationFrame(() => {
          try {
            document.getElementById('forgot-password-email')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } catch {}
          setFocus('email');
        });
        return;
      }

      toast.success('Password reset email sent. Please check your inbox.');
    } catch (error: any) {
      const combined = collectForgotPasswordApiText(error?.response?.data) || String(error?.message || '');
      if (isForgotPasswordUserNotRegisteredMessage(combined)) {
        setError('email', { type: 'server', message: 'User not registered' });
        requestAnimationFrame(() => {
          try {
            document.getElementById('forgot-password-email')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } catch {}
          setFocus('email');
        });
        return;
      }
      toast.error(combined || error?.response?.data?.message || 'Failed to send reset email');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Forgot Password</h1>
        <p className="text-gray-600 mb-8">
          Enter your email address and we&apos;ll send you a link to reset your password.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" aria-busy={formLocked}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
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
                id="forgot-password-email"
                type="text"
                inputMode="email"
                autoComplete="email"
                placeholder="Enter your email"
                disabled={formLocked}
                className={`w-full rounded-xl border bg-white px-10 py-3 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70 ${
                  errors.email ? 'border-red-300 focus:border-red-400 focus:ring-red-400/15' : 'border-gray-200'
                }`}
              />
            </div>
            {errors.email && (
              <p className="text-sm font-medium text-red-500 dark:text-red-500 mt-1" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={formLocked}
            className="btn-primary w-full"
          >
            {formLocked ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/login"
            tabIndex={formLocked ? -1 : 0}
            aria-disabled={formLocked}
            onClick={(e) => {
              if (formLocked) e.preventDefault();
            }}
            className={`text-sm text-primary-600 hover:underline ${
              formLocked ? 'pointer-events-none opacity-50 cursor-not-allowed' : ''
            }`}
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
