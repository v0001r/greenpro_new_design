'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import { authService } from '@/services/auth.service';
import { VendorRecaptchaNotice } from '@/components/auth/VendorRecaptchaNotice';
import {
  isRecaptchaDevBypassEnabled,
  RECAPTCHA_DEV_TEST_TOKEN,
  RECAPTCHA_V3_SIGNUP_ACTION,
} from '@/lib/recaptchaConfig';
import { Award, Users, BarChart3, Building2, Mail, Lock, Eye, EyeOff, User } from 'lucide-react';
import Link from 'next/link';
import { publicPath } from '@/lib/publicPath';
import { getVendorLoginEmailFormatError } from '@/lib/authEmailValidation';
import { collapseMultipleSpaces } from '@/lib/collapseMultipleSpaces';
import { validatePasswordStrength } from '@/lib/newPasswordStrength';
import type { CountryCode } from 'libphonenumber-js';
import { CountryCodeSelector } from '@/components/CountryCodeSelector';
import {
  formatNanpNationalDisplay,
  isNanpDialCode,
  NANP_NATIONAL_DIGIT_COUNT,
  validateIndiaNationalMobileOnChange,
  validatePhone,
} from '@/lib/phoneValidation';
import {
  extractRegisterVendorErrorPayload,
  applyVendorSignupFieldErrors,
  hasVendorSignupFieldErrors,
} from '@/lib/parseVendorSignupFieldErrors';

interface SignUpForm {
  companyName: string;
  name: string;
  companySize: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

function validateSignupName(value: string): true | string {
  const t = String(value ?? '');
  const trimmed = t.trim();
  if (!trimmed) return 'Name is required';
  if (!/^[a-zA-Z ]+$/.test(t)) return 'Only letters and spaces are allowed';
  if (trimmed.length < 3) return 'Minimum 3 characters are allowed';
  if (t.length > 75) return 'Maximum 75 characters are allowed';
  return true;
}

/**
 * Company name: collapse spaces, trim. Single word → min 3 chars.
 * If there is a space, every word after the first must be at least 3 characters (on change).
 */
function validateSignupCompanyName(value: string): true | string {
  const t = collapseMultipleSpaces(String(value ?? '')).trim();
  if (!t) return 'Company name is required';
  const parts = t.split(' ');
  if (parts.length === 1) {
    return parts[0].length >= 3 ? true : 'Minimum 3 characters are allowed';
  }
  const afterFirstSpace = parts.slice(1);
  if (afterFirstSpace.some((w) => w.length < 3)) {
    return 'Minimum 3 characters are allowed';
  }
  return true;
}

function validateCompanySizeField(value: string): true | string {
  const t = String(value ?? '').trim();
  if (!t) return 'Company size is required';
  if (!/^\d+$/.test(t)) return 'Only numbers are allowed';
  if (t.length > 20) return 'Company size is too long';
  const n = Number.parseInt(t, 10);
  if (!Number.isFinite(n) || n < 1) {
    return 'Company size must be 1 or greater.';
  }
  return true;
}

const INTL_PHONE_COUNTRY_MSG = 'Invalid phone number for selected country code.';

/** Non-India country code validity — shown while typing (on change) only. */
function getIntlPhoneCountryErrorOnChange(
  dialCode: string,
  digits: string,
  regionCode: CountryCode | null
): string | undefined {
  if (dialCode === '+91') return undefined;
  if (!digits) return undefined;
  if (isNanpDialCode(dialCode) && digits.length < NANP_NATIONAL_DIGIT_COUNT) {
    return undefined;
  }
  const nonIndiaError = validatePhone(
    { countryCode: dialCode, number: digits },
    true,
    'Phone number',
    regionCode
  );
  return nonIndiaError ? INTL_PHONE_COUNTRY_MSG : undefined;
}

/** RHF validate while typing — incomplete NANP and India (+91) numbers stay valid until length is complete. */
function validateSignupPhoneField(
  value: string,
  dialCode: string,
  regionCode: CountryCode | null
): true | string {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return 'Phone number is required';
  if (dialCode !== '+91') {
    if (isNanpDialCode(dialCode) && digits.length < NANP_NATIONAL_DIGIT_COUNT) {
      return true;
    }
    if (isNanpDialCode(dialCode) && digits.length !== NANP_NATIONAL_DIGIT_COUNT) {
      return INTL_PHONE_COUNTRY_MSG;
    }
    const nonIndiaError = validatePhone(
      { countryCode: dialCode, number: digits },
      true,
      'Phone number',
      regionCode
    );
    return nonIndiaError ? INTL_PHONE_COUNTRY_MSG : true;
  }
  return validateIndiaNationalMobileOnChange(digits, {
    empty: 'Phone number is required',
    prefix: 'Indian mobile numbers must start with 6, 7, 8, or 9',
    incomplete: 'Enter a 10-digit mobile number.',
    invalid: 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
    tenDigits: 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
  });
}

/** Full phone rules on signup submit (including incomplete NANP). */
function validateSignupPhoneStrict(
  value: string,
  dialCode: string,
  regionCode: CountryCode | null
): true | string {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return 'Phone number is required';
  if (dialCode !== '+91') {
    if (isNanpDialCode(dialCode) && digits.length !== NANP_NATIONAL_DIGIT_COUNT) {
      return INTL_PHONE_COUNTRY_MSG;
    }
    const nonIndiaError = validatePhone(
      { countryCode: dialCode, number: digits },
      true,
      'Phone number',
      regionCode
    );
    return nonIndiaError ? INTL_PHONE_COUNTRY_MSG : true;
  }
  const d = digits.slice(0, 10);
  if (!/^[6-9]/.test(d)) {
    return 'Indian mobile numbers must start with 6, 7, 8, or 9';
  }
  if (d.length < 10) {
    return 'Enter a 10-digit mobile number.';
  }
  if (!/^[6-9]\d{9}$/.test(d)) {
    return 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
  }
  return true;
}

export default function SignUpPage() {
  const router = useRouter();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const [captchaError, setCaptchaError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('+91');
  const [phoneCountryIso, setPhoneCountryIso] = useState<CountryCode>('IN');
  const phoneDialRef = useRef(phoneCountryCode);
  const phoneIsoRef = useRef(phoneCountryIso);
  phoneDialRef.current = phoneCountryCode;
  phoneIsoRef.current = phoneCountryIso;
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    setValue,
    trigger,
    getValues,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<SignUpForm>({
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      companyName: '',
      name: '',
      companySize: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const password = watch('password');
  const formLocked = isSubmitting;

  const validatePassword = (value: string) =>
    validatePasswordStrength(value, { emptyMessage: 'Password is required' });

  const applyRegisterVendorFailure = (payload: unknown): boolean => {
    const body = extractRegisterVendorErrorPayload(payload);
    let fieldErrors: { companyName?: string; email?: string; phone?: string } = {};

    flushSync(() => {
      setSubmitError('');
      clearErrors(['companyName', 'email', 'phone']);
      fieldErrors = applyVendorSignupFieldErrors(body, setError);
    });

    if (!hasVendorSignupFieldErrors(fieldErrors)) return false;

    const fieldsWithErrors: Array<'companyName' | 'email' | 'phone'> = [];
    if (fieldErrors.companyName) fieldsWithErrors.push('companyName');
    if (fieldErrors.email) fieldsWithErrors.push('email');
    if (fieldErrors.phone) fieldsWithErrors.push('phone');

    const scrollOrder: Array<{ field: 'companyName' | 'email' | 'phone'; id: string }> = [
      { field: 'companyName', id: 'signup-company-name' },
      { field: 'email', id: 'signup-email' },
      { field: 'phone', id: 'signup-phone' },
    ];
    const target =
      scrollOrder.find((item) => fieldsWithErrors.includes(item.field)) ?? scrollOrder[0];
    requestAnimationFrame(() => {
      try {
        document.getElementById(target.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {}
      setFocus(target.field);
    });
    return true;
  };

  const onSubmit = async (data: SignUpForm) => {
    setCaptchaError('');
    setSubmitError('');
    const phoneCheck = validateSignupPhoneStrict(data.phone, phoneCountryCode, phoneCountryIso);
    if (phoneCheck !== true) {
      setError('phone', { type: 'validate', message: phoneCheck });
      return;
    }
    if (data.password !== data.confirmPassword) {
      setError('confirmPassword', {
        type: 'validate',
        message: 'Passwords do not match',
      });
      return;
    }

    let resolvedCaptchaToken: string | null = null;
    if (isRecaptchaDevBypassEnabled()) {
      resolvedCaptchaToken = RECAPTCHA_DEV_TEST_TOKEN;
    } else if (!executeRecaptcha) {
      setCaptchaError('reCAPTCHA is still loading. Please try again.');
      return;
    } else {
      try {
        resolvedCaptchaToken = await executeRecaptcha(RECAPTCHA_V3_SIGNUP_ACTION);
      } catch {
        setCaptchaError('reCAPTCHA verification failed. Please try again.');
        return;
      }
    }

    if (!resolvedCaptchaToken) {
      setCaptchaError('reCAPTCHA verification failed. Please try again.');
      return;
    }

    try {
      const phoneDigits = String(data.phone ?? "").replace(/\D/g, "");
      const phoneWithCountry = `${phoneCountryCode}${phoneDigits}`;
      const payload = {
        ...data,
        phone: phoneWithCountry,
        countryCode: phoneCountryCode,
        captchaToken: resolvedCaptchaToken,
      };

      const response = await authService.registerVendor({
        ...payload,
      });

      if (
        response &&
        typeof response === 'object' &&
        (response as { success?: boolean }).success === false
      ) {
        if (applyRegisterVendorFailure(response)) return;
        setSubmitError('Registration failed. Please check your details and try again.');
        return;
      }

      router.replace(`/verify-otp?email=${encodeURIComponent(data.email)}`);
      sessionStorage.setItem('vendor-registration-email', data.email.trim());
    } catch (error: unknown) {
      if (applyRegisterVendorFailure(error)) return;
      setSubmitError('Registration failed. Please check your details and try again.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-primary-50 via-white to-primary-50">
      {/* Main content (Info + Signup) */}
      <div className="flex-1 flex">
        {/* Left Panel - Promotional Content */}
        <div className="hidden lg:flex lg:w-1/2 p-8 lg:py-12 lg:pl-12 lg:pr-8 flex flex-col justify-center items-end">
          <div className="w-full max-w-lg">
            <p className="text-xs text-gray-600 uppercase tracking-wider mb-3">GET STARTED</p>
            <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4 leading-tight">Join GreenPro Today</h1>
            <p className="text-gray-700 mb-8 text-base leading-relaxed">
              Start your sustainability certification journey with GreenPro. Get recognized for your environmental initiatives and join hundreds of companies committed to sustainable practices.
            </p>

            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-primary-100 rounded-full flex-shrink-0 mt-0.5">
                  <Award size={18} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-0.5 text-sm">CII Certification</h3>
                  <p className="text-gray-600 text-xs leading-relaxed">
                    Get certified through Confederation of Indian Industry standards
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-primary-100 rounded-full flex-shrink-0 mt-0.5">
                  <Users size={18} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-0.5 text-sm">Facilitator Support</h3>
                  <p className="text-gray-600 text-xs leading-relaxed">
                    Work with certified facilitators for guided certification process
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-primary-100 rounded-full flex-shrink-0 mt-0.5">
                  <BarChart3 size={18} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-0.5 text-sm">Track Your Impact</h3>
                  <p className="text-gray-600 text-xs leading-relaxed">
                    Monitor your sustainability metrics and improvement over time
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Signup Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center lg:justify-start p-6 lg:py-10 lg:pl-8 lg:pr-12">
          <div className="w-full max-w-lg">
            {/* Form Card */}
            <div className="bg-white rounded-2xl shadow-[0_12px_30px_rgba(16,24,40,0.10)] border border-gray-100 p-6 lg:p-8">
              {/* Logo */}
              <div className="flex items-center justify-center gap-3 mb-4">
                <img src={publicPath('/logo.png')} alt="GreenPro Logo" className="w-12 h-12 object-contain" />
                <h1 className="text-2xl font-bold text-gray-900 leading-none">GreenPro</h1>
              </div>

              <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-1 text-center">Sign Up</h2>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" aria-busy={formLocked}>
              {/* Company Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-900 mb-2">
                  Company Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Building2 size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    {...register('companyName', {
                      validate: validateSignupCompanyName,
                      onChange: (e) => {
                        const el = e.target as HTMLInputElement;
                        const next = collapseMultipleSpaces(el.value);
                        if (next !== el.value) el.value = next;
                        setValue('companyName', next, { shouldValidate: true, shouldDirty: true });
                        if (submitError) setSubmitError('');
                      },
                    })}
                    id="signup-company-name"
                    type="text"
                    autoComplete="organization"
                    placeholder="Enter company name"
                    className={`w-full rounded-xl border bg-white px-10 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70 ${
                      errors.companyName ? 'border-red-300 focus:border-red-400 focus:ring-red-400/15' : 'border-gray-200'
                    }`}
                    disabled={formLocked}
                  />
                </div>
                {errors.companyName && (
                  <p className="text-sm font-medium text-red-500 dark:text-red-500 mt-1" role="alert">{errors.companyName.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                {/* Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-900 mb-2">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      {...register('name', {
                        required: 'Name is required',
                        validate: validateSignupName,
                        onChange: (e) => {
                          const el = e.target as HTMLInputElement;
                          let v = el.value.replace(/[^a-zA-Z ]/g, '');
                          v = collapseMultipleSpaces(v);
                          if (v.length > 75) v = v.slice(0, 75);
                          if (v !== el.value) el.value = v;
                          void trigger('name');
                        },
                      })}
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      className={`w-full rounded-xl border bg-white px-10 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70 ${
                        errors.name ? 'border-red-300 focus:border-red-400 focus:ring-red-400/15' : 'border-gray-200'
                      }`}
                      disabled={formLocked}
                    />
                  </div>
                  {errors.name && (
                    <p className="text-sm font-medium text-red-500 dark:text-red-500 mt-1" role="alert">{errors.name.message}</p>
                  )}
                </div>

                {/* Company Size */}
                <div>
                  <label className="block text-xs font-semibold text-gray-900 mb-2">
                    Company Size <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <BarChart3 size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      {...register('companySize', {
                        required: 'Company size is required',
                        validate: validateCompanySizeField,
                        onChange: (e) => {
                          const el = e.target as HTMLInputElement;
                          let v = el.value.replace(/\D/g, '');
                          if (v.length > 20) v = v.slice(0, 20);
                          if (v !== el.value) el.value = v;
                          void trigger('companySize');
                        },
                      })}
                      id="signup-company-size"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="e.g. 50"
                      className={`w-full rounded-xl border bg-white px-10 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70 ${
                        errors.companySize ? 'border-red-300 focus:border-red-400 focus:ring-red-400/15' : 'border-gray-200'
                      }`}
                      disabled={formLocked}
                    />
                  </div>
                  {errors.companySize && (
                    <p className="text-sm font-medium text-red-500 dark:text-red-500 mt-1" role="alert">{errors.companySize.message}</p>
                  )}
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-gray-900 mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    {...register('email', {
                      onChange: (e) => {
                        const el = e.target as HTMLInputElement;
                        const next = collapseMultipleSpaces(el.value);
                        if (next !== el.value) el.value = next;
                        clearErrors('email');
                        void trigger('email');
                        if (submitError) setSubmitError('');
                      },
                      validate: (v) => {
                        const err = getVendorLoginEmailFormatError(v);
                        return err === undefined ? true : err;
                      },
                    })}
                    id="signup-email"
                    type="text"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    className={`w-full rounded-xl border bg-white px-10 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70 ${
                      errors.email ? 'border-red-300 focus:border-red-400 focus:ring-red-400/15' : 'border-gray-200'
                    }`}
                    disabled={formLocked}
                  />
                </div>
                {errors.email && (
                  <p className="text-sm font-medium text-red-500 dark:text-red-500 mt-1" role="alert">{errors.email.message}</p>
                )}
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-semibold text-gray-900 mb-2">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className={`relative flex h-[46px] rounded-xl border bg-white shadow-sm transition-all focus-within:border-primary-500 focus-within:ring-4 focus-within:ring-primary-500/15 ${
                  errors.phone ? 'border-red-300 focus-within:border-red-400 focus-within:ring-red-400/15' : 'border-gray-200'
                } ${formLocked ? 'opacity-70' : ''}`}>
                  <CountryCodeSelector
                    value={phoneCountryCode}
                    countryIso={phoneCountryIso}
                    disabled={formLocked}
                    onChange={(dialCode, countryIso) => {
                      if (formLocked) return;
                      const iso = countryIso as CountryCode;
                      phoneDialRef.current = dialCode;
                      phoneIsoRef.current = iso;
                      setPhoneCountryCode(dialCode);
                      setPhoneCountryIso(iso);
                      let digits = String(getValues('phone') ?? '').replace(/\D/g, '');
                      if (dialCode === '+91') {
                        digits = digits.slice(0, 10);
                      } else if (isNanpDialCode(dialCode)) {
                        digits = digits.slice(0, NANP_NATIONAL_DIGIT_COUNT);
                      }
                      const nextPhone =
                        dialCode === '+91'
                          ? digits
                          : isNanpDialCode(dialCode)
                            ? formatNanpNationalDisplay(digits)
                            : digits;
                      clearErrors('phone');
                      if (submitError) setSubmitError('');
                      setValue('phone', nextPhone, { shouldValidate: true, shouldDirty: true });
                      if (dialCode !== '+91') {
                        const intlErr = getIntlPhoneCountryErrorOnChange(dialCode, digits, iso);
                        if (intlErr) {
                          setError('phone', { type: 'validate', message: intlErr });
                        }
                      }
                    }}
                    buttonClassName="h-full w-[138px] border-0 border-r border-gray-200 rounded-l-xl rounded-r-none"
                    dropdownClassName="z-[70]"
                  />
                  <input
                    {...register('phone', {
                      onChange: (e) => {
                        let digits = String(e.target.value ?? '').replace(/\D/g, '');
                        if (phoneCountryCode === '+91') {
                          digits = digits.slice(0, 10);
                          e.target.value = digits;
                        } else if (isNanpDialCode(phoneCountryCode)) {
                          digits = digits.slice(0, NANP_NATIONAL_DIGIT_COUNT);
                          e.target.value = formatNanpNationalDisplay(digits);
                        } else {
                          e.target.value = digits;
                        }
                        clearErrors('phone');
                        if (submitError) setSubmitError('');
                        if (phoneCountryCode !== '+91') {
                          const intlErr = getIntlPhoneCountryErrorOnChange(
                            phoneCountryCode,
                            digits,
                            phoneCountryIso
                          );
                          if (intlErr) {
                            setError('phone', { type: 'validate', message: intlErr });
                          }
                        } else {
                          void trigger('phone');
                        }
                      },
                      validate: (value) =>
                        validateSignupPhoneField(value, phoneDialRef.current, phoneIsoRef.current),
                    })}
                    id="signup-phone"
                    type="tel"
                    placeholder={
                      phoneCountryCode === '+91'
                        ? 'Enter mobile number (10 digits)'
                        : isNanpDialCode(phoneCountryCode)
                          ? '(437) 684-8686'
                          : 'Enter mobile number'
                    }
                    className="w-full rounded-r-xl border-0 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70"
                    disabled={formLocked}
                  />
                </div>
                {errors.phone && (
                  <p className="text-sm font-medium text-red-500 dark:text-red-500 mt-1" role="alert">{errors.phone.message}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-gray-900 mb-2">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    {...register('password', {
                      validate: validatePassword,
                      onChange: (e) => {
                        const el = e.target as HTMLInputElement;
                        const next = collapseMultipleSpaces(el.value);
                        if (next !== el.value) el.value = next;
                        void trigger('password');
                      },
                    })}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter password"
                    className={`w-full rounded-xl border bg-white px-10 pr-11 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70 ${
                      errors.password ? 'border-red-300 focus:border-red-400 focus:ring-red-400/15' : 'border-gray-200'
                    }`}
                    disabled={formLocked}
                  />
                  <button
                    type="button"
                    disabled={formLocked}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition disabled:pointer-events-none disabled:opacity-40"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-sm font-medium text-red-500 dark:text-red-500 mt-1" role="alert">{errors.password.message}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-gray-900 mb-2">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    {...register('confirmPassword', {
                      required: 'Please confirm your password',
                      validate: (value) =>
                        value === password || 'Passwords do not match',
                      onChange: (e) => {
                        const el = e.target as HTMLInputElement;
                        const next = collapseMultipleSpaces(el.value);
                        if (next !== el.value) el.value = next;
                        void trigger('confirmPassword');
                        void trigger('password');
                      },
                    })}
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm password"
                    className={`w-full rounded-xl border bg-white px-10 pr-11 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70 ${
                      errors.confirmPassword ? 'border-red-300 focus:border-red-400 focus:ring-red-400/15' : 'border-gray-200'
                    }`}
                    disabled={formLocked}
                  />
                  <button
                    type="button"
                    disabled={formLocked}
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition disabled:pointer-events-none disabled:opacity-40"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-sm font-medium text-red-500 dark:text-red-500 mt-1" role="alert">{errors.confirmPassword.message}</p>
                )}
              </div>

              <VendorRecaptchaNotice error={captchaError || undefined} />
              {isRecaptchaDevBypassEnabled() ? (
                <p className="mt-1 text-xs text-gray-500">
                  Local dev: add <span className="font-mono">localhost</span> to your reCAPTCHA v3 site
                  domains in Google Admin if verification fails.
                </p>
              ) : null}

              {/* Register Button */}
              <button
                type="submit"
                disabled={formLocked}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {formLocked ? 'Registering...' : 'Register'}
              </button>
              {submitError ? (
                <p className="mt-2 text-sm font-medium text-red-500 dark:text-red-500" role="alert">
                  {submitError}
                </p>
              ) : null}
            </form>

            {/* Login Link */}
            <div className="mt-7 pt-6 border-t border-gray-100 text-center">
              <p className="text-xs text-gray-600">
                Already have an account?{' '}
                <Link
                  href="/login"
                  tabIndex={formLocked ? -1 : 0}
                  aria-disabled={formLocked}
                  onClick={(e) => {
                    if (formLocked) e.preventDefault();
                  }}
                  className={`text-primary-600 hover:text-primary-700 font-semibold transition-colors ${
                    formLocked ? 'pointer-events-none opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  Login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Footer (full width) */}
      <footer className="w-full px-6 lg:px-12 py-4 text-xs text-gray-500">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© 2026 GreenPro. All rights reserved.</p>
          <p className="text-primary-600">Designed for clarity, security, and ease of use.</p>
        </div>
      </footer>
    </div>
  );
}
