'use client';

import { useMemo, useState } from 'react';
import { useForm, type SubmitErrorHandler } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import MainLayout from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/portal-shell';
import { vendorService } from '@/services/vendor.service';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { vendorRoute } from '@/lib/publicPath';
import { useAuth } from '@/context/AuthContext';
import { validatePasswordStrength } from '@/lib/newPasswordStrength';
import { VENDOR_FIELD_ERROR_TEXT_SM } from '@/lib/vendorFieldErrorTextClass';
import { cn } from '@/lib/cn';
import { motion } from '@/lib/motion';

interface ChangePasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const inputCls =
  'w-full rounded-md border border-border bg-surface py-2.5 pl-9 pr-10 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-70';

const labelCls = 'text-[11px] font-medium uppercase tracking-wider text-muted-foreground';

export default function ChangePasswordPage() {
  const { logout } = useAuth();
  const router = useRouter();
  const [show, setShow] = useState<{ current: boolean; next: boolean; confirm: boolean }>({
    current: false,
    next: false,
    confirm: false,
  });

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    trigger,
    setFocus,
    formState: { errors, isSubmitting, dirtyFields, isSubmitted },
    watch,
    getValues,
  } = useForm<ChangePasswordForm>({
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const formLocked = isSubmitting;
  watch(['newPassword', 'confirmPassword']);

  const validatePassword = (value: string) =>
    validatePasswordStrength(value, { emptyMessage: 'New password is required' });

  const validateNewPassword = (value: string) => {
    const base = validatePassword(value);
    if (base !== true) return base;
    const cur = String(getValues('currentPassword') ?? '');
    const next = String(value ?? '');
    if (next && cur && next === cur) {
      return 'New password must not be the same as current password';
    }
    return true;
  };

  const inputErrorClass = useMemo(() => 'border-destructive/50 focus:border-destructive focus:ring-destructive/15', []);
  const errorTextClass = VENDOR_FIELD_ERROR_TEXT_SM;

  function readChangePasswordApiMessage(payload: unknown): string {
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

  const onSubmit = async (data: ChangePasswordForm) => {
    clearErrors('currentPassword');
    try {
      const res = (await vendorService.changePassword(data)) as Record<string, unknown> | undefined;
      const combined = readChangePasswordApiMessage(res);
      if (/current password is incorrect|incorrect current password|wrong current password/i.test(combined)) {
        setError('currentPassword', {
          type: 'server',
          message: 'Current password is incorrect',
        });
        return;
      }
      toast.success('Password changed successfully. Please sign in again.');
      logout();
    } catch (error: unknown) {
      const err = error as { response?: { data?: unknown }; message?: string };
      const combined =
        readChangePasswordApiMessage(err?.response?.data) || String(err?.message || '');
      if (/current password is incorrect|incorrect current password|wrong current password/i.test(combined)) {
        setError('currentPassword', {
          type: 'server',
          message: 'Current password is incorrect',
        });
        return;
      }
      const msg =
        (err?.response?.data as { message?: string } | undefined)?.message ||
        combined ||
        'Failed to change password';
      toast.error(msg);
    }
  };

  const onInvalid: SubmitErrorHandler<ChangePasswordForm> = (errs) => {
    if (errs.currentPassword) void setFocus('currentPassword');
    else if (errs.newPassword) void setFocus('newPassword');
    else if (errs.confirmPassword) void setFocus('confirmPassword');
  };

  const showCurrentPasswordError =
    !!errors.currentPassword &&
    (errors.currentPassword.type === 'server' ||
      !!dirtyFields.currentPassword ||
      isSubmitted);
  const showNewPasswordError =
    !!errors.newPassword && (!!dirtyFields.newPassword || isSubmitted);
  const showConfirmPasswordError =
    !!errors.confirmPassword && (!!dirtyFields.confirmPassword || isSubmitted);

  const fields = [
    {
      key: 'current' as const,
      name: 'currentPassword' as const,
      label: 'Current password',
      placeholder: 'Enter current password',
      showKey: 'current' as const,
      showError: showCurrentPasswordError,
      registerOpts: {
        required: 'Current password is required' as const,
        onChange: () => clearErrors('currentPassword'),
      },
      validate: undefined as undefined,
    },
    {
      key: 'next' as const,
      name: 'newPassword' as const,
      label: 'New password',
      placeholder: 'Enter new password',
      showKey: 'next' as const,
      showError: showNewPasswordError,
      registerOpts: {
        validate: validateNewPassword,
        onChange: () => {
          void trigger('confirmPassword');
        },
      },
      validate: validateNewPassword,
    },
    {
      key: 'confirm' as const,
      name: 'confirmPassword' as const,
      label: 'Confirm new password',
      placeholder: 'Re-enter new password',
      showKey: 'confirm' as const,
      showError: showConfirmPasswordError,
      registerOpts: {
        validate: (value: string) => {
          const v = String(value ?? '').trim();
          if (!v) return 'Please confirm your password';
          const next = String(getValues('newPassword') ?? '').trim();
          if (v !== next) return 'Passwords do not match';
          return true;
        },
        onChange: () => {
          void trigger('confirmPassword');
        },
      },
      validate: undefined as undefined,
    },
  ];

  return (
    <MainLayout>
      <PageHeader
        title="Change Password"
        breadcrumb={['Home', 'Profile', 'Change Password']}
      />

      <form
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        className="max-w-md space-y-5 border-t border-border-subtle pt-8"
        aria-busy={formLocked}
      >
        {fields.map((f) => (
          <div key={f.key} className="flex flex-col gap-1.5">
            <label className={labelCls}>
              {f.label} <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                {...register(f.name, f.registerOpts)}
                type={show[f.showKey] ? 'text' : 'password'}
                placeholder={f.placeholder}
                className={cn(inputCls, f.showError && inputErrorClass)}
                disabled={formLocked}
              />
              <button
                type="button"
                disabled={formLocked}
                onClick={() => setShow((s) => ({ ...s, [f.showKey]: !s[f.showKey] }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:pointer-events-none"
                aria-label={show[f.showKey] ? `Hide ${f.label}` : `Show ${f.label}`}
              >
                {show[f.showKey] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {f.showError ? (
              <p className={errorTextClass} role="alert">
                {errors[f.name]?.message}
              </p>
            ) : null}
          </div>
        ))}

        <p className="text-xs text-muted-foreground">
          Use at least 8 characters with a mix of letters, numbers and symbols.
        </p>

        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            disabled={formLocked}
            className={cn(motion.btnPrimary, 'px-5 py-2.5 h-auto')}
          >
            {formLocked ? 'Updating…' : 'Update password'}
          </button>
          <button
            type="button"
            disabled={formLocked}
            onClick={() => router.push(vendorRoute('/profile/edit'))}
            className={cn(motion.btnOutline, 'px-5 py-2.5 h-auto')}
          >
            Cancel
          </button>
        </div>
      </form>
    </MainLayout>
  );
}
