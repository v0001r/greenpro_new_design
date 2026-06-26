import { VendorRecaptchaProvider } from '@/components/auth/VendorRecaptchaProvider';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <VendorRecaptchaProvider>{children}</VendorRecaptchaProvider>;
}
