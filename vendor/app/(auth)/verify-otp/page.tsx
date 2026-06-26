'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { authService } from '@/services/auth.service';
import { Shield } from 'lucide-react';
import Link from 'next/link';
import { publicPath } from '@/lib/publicPath';

const REGISTRATION_EMAIL_STORAGE_KEY = 'vendor-registration-email';
const DEFAULT_RESEND_COOLDOWN_SECONDS = 60;

interface VerifyOtpForm {
  otp: string;
}

function formatResendCountdown(seconds: number): string {
  return `Resend in 0:${String(seconds).padStart(2, '0')}`;
}

function readRegistrationEmail(searchEmail: string | null): string {
  const fromQuery = String(searchEmail ?? '').trim();
  if (fromQuery) return fromQuery;
  if (typeof window === 'undefined') return '';
  return String(sessionStorage.getItem(REGISTRATION_EMAIL_STORAGE_KEY) ?? '').trim();
}

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [registrationEmail, setRegistrationEmail] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [isResending, setIsResending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpForm>();

  useEffect(() => {
    const email = readRegistrationEmail(searchParams.get('email'));
    if (!email) {
      toast.error('Email is required');
      router.push('/signup');
      return;
    }
    setRegistrationEmail(email);
    sessionStorage.setItem(REGISTRATION_EMAIL_STORAGE_KEY, email);
    toast.success('OTP sent to your email');
  }, [searchParams, router]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setResendSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  const handleResendOtp = useCallback(async () => {
    if (resendSeconds > 0 || isResending || !registrationEmail) return;

    setIsResending(true);
    try {
      await authService.resendRegistrationOtp(registrationEmail);
      toast.success('Verification code sent to your email.');
      setResendSeconds(DEFAULT_RESEND_COOLDOWN_SECONDS);
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { status?: number; data?: { message?: string; retryAfterSeconds?: number } };
        message?: string;
      };
      const body = axiosError.response?.data;
      const message =
        body?.message || axiosError.message || 'Could not resend OTP';
      const status = axiosError.response?.status;

      if (status === 400 && /already verified/i.test(message)) {
        toast.error(message);
        router.replace('/login');
        return;
      }

      const retryAfter = Number(body?.retryAfterSeconds);
      if (status === 429 || (Number.isFinite(retryAfter) && retryAfter > 0)) {
        setResendSeconds(
          Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter
            : DEFAULT_RESEND_COOLDOWN_SECONDS
        );
      }

      toast.error(message);
    } finally {
      setIsResending(false);
    }
  }, [isResending, registrationEmail, resendSeconds, router]);

  const onSubmit = async (data: VerifyOtpForm) => {
    if (!registrationEmail) {
      toast.error('Email is required');
      return;
    }

    try {
      await authService.verifyOtp({
        email: registrationEmail,
        otp: data.otp,
      });
      sessionStorage.removeItem(REGISTRATION_EMAIL_STORAGE_KEY);
      toast.success('Email verified successfully');
      router.replace('/login');
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      toast.error(
        axiosError.response?.data?.message ||
          axiosError.message ||
          'Invalid OTP. Please try again.'
      );
    }
  };

  const resendDisabled = resendSeconds > 0 || isResending || !registrationEmail;
  const resendLabel = isResending
    ? 'Sending...'
    : resendSeconds > 0
      ? formatResendCountdown(resendSeconds)
      : 'Resend OTP';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden w-full max-w-4xl flex">
        <div className="flex-1 bg-primary-50 flex items-center justify-center p-12 hidden md:flex">
          <div className="text-center">
            <div className="w-32 h-32 mx-auto mb-6 flex items-center justify-center">
              <img src={publicPath('/logo.png')} alt="GreenPro Logo" className="w-32 h-32 object-contain" />
            </div>
            <h1 className="text-4xl font-bold text-primary-800 mb-4">Verify Email</h1>
            <p className="text-primary-700">
              We&apos;ve sent a verification code to your email address. Please enter it below.
            </p>
          </div>
        </div>

        <div className="flex-1 p-12 flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Verify OTP</h2>
            <p className="text-gray-600 mb-8">
              Enter the 6-digit code sent to{' '}
              <span className="font-semibold">{registrationEmail}</span>
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" aria-busy={isSubmitting}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  OTP Code <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    {...register('otp', {
                      required: 'OTP is required',
                      pattern: {
                        value: /^\d{6}$/,
                        message: 'OTP must be a 6-digit number',
                      },
                    })}
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter 6-digit OTP"
                    className="input-field pl-10 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70"
                    maxLength={6}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.otp && (
                  <p className="mt-1 text-sm font-medium text-red-500 dark:text-red-500" role="alert">
                    {errors.otp.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !registrationEmail}
                className="btn-primary w-full"
              >
                {isSubmitting ? 'Verifying...' : 'Verify Email'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-600 text-sm mb-4">Didn&apos;t receive the code?</p>
              <button
                type="button"
                onClick={() => void handleResendOtp()}
                disabled={resendDisabled}
                className="text-sm text-primary-600 hover:underline font-medium disabled:pointer-events-none disabled:opacity-50"
              >
                {resendLabel}
              </button>
            </div>

            <p className="mt-6 text-center text-gray-600 text-sm">
              Already verified?{' '}
              <Link
                href="/login"
                tabIndex={isSubmitting ? -1 : 0}
                aria-disabled={isSubmitting}
                onClick={(e) => {
                  if (isSubmitting) e.preventDefault();
                }}
                className={`text-primary-600 hover:underline font-medium ${
                  isSubmitting ? 'pointer-events-none opacity-50 cursor-not-allowed' : ''
                }`}
              >
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
          <div className="text-center">
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
