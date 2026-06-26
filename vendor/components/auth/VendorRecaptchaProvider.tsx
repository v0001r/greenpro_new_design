'use client';

import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';
import { getRecaptchaSiteKey } from '@/lib/recaptchaConfig';

type VendorRecaptchaProviderProps = {
  children: React.ReactNode;
};

/** Loads reCAPTCHA v3 for auth routes (signup). */
export function VendorRecaptchaProvider({ children }: VendorRecaptchaProviderProps) {
  const siteKey = getRecaptchaSiteKey();


  
  if (!siteKey) {
    return <>{children}</>;
  }

  return (
    <GoogleReCaptchaProvider
      reCaptchaKey={siteKey}
      language="en"
      scriptProps={{
        async: true,
        defer: true,
        appendTo: 'head',
      }}
    >
      {children}
    </GoogleReCaptchaProvider>
  );
}
