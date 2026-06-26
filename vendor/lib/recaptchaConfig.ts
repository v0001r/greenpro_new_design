/** Trimmed v3 site key from env, with repo default for local/dev when unset. */
export function getRecaptchaSiteKey(): string {
  const fromEnv = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim();
  if (fromEnv) return fromEnv;
  return '6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4';
}

/** reCAPTCHA v3 action name sent with execute() and verified server-side. */
export const RECAPTCHA_V3_SIGNUP_ACTION = 'signup';

/** Backend accepts this in development when Google widget is unavailable. */
export const RECAPTCHA_DEV_TEST_TOKEN = 'test-token';

export function isRecaptchaDevBypassEnabled(): boolean {
  return process.env.NODE_ENV === 'development';
}
