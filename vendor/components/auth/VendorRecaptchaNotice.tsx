type VendorRecaptchaNoticeProps = {
  error?: string;
};

/** Required Google disclosure for invisible reCAPTCHA v3. */
export function VendorRecaptchaNotice({ error }: VendorRecaptchaNoticeProps) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-gray-500 leading-relaxed">
        This site is protected by reCAPTCHA and the Google{' '}
        <a
          href="https://policies.google.com/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary-600 hover:text-primary-700 underline"
        >
          Privacy Policy
        </a>{' '}
        and{' '}
        <a
          href="https://policies.google.com/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary-600 hover:text-primary-700 underline"
        >
          Terms of Service
        </a>{' '}
        apply.
      </p>
      {error ? (
        <p className="text-sm font-medium text-red-500 dark:text-red-500" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
