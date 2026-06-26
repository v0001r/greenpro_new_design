import type { ReactNode } from 'react';
import { AuthMarketingPanel } from '@/components/auth/auth-marketing-panel';
import { AuthPageFooter } from '@/components/auth/auth-page-footer';
import { GreenProBrand } from '@/components/brand/greenpro-brand';
import { cn } from '@/lib/cn';

type AuthLayoutProps = {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
  cardClassName?: string;
};

export function AuthLayout({
  eyebrow,
  title,
  description,
  children,
  cardClassName,
}: AuthLayoutProps) {
  return (
    <div className="auth-page-bg flex min-h-dvh flex-col bg-[radial-gradient(ellipse_at_top_left,#f0fdf4,#fafafa_45%,#ffffff)]">
      <div className="auth-orb auth-orb-1" aria-hidden />
      <div className="auth-orb auth-orb-2" aria-hidden />
      <div className="auth-orb auth-orb-3" aria-hidden />

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:gap-12 lg:py-10">
        <AuthMarketingPanel eyebrow={eyebrow} title={title} description={description} />

        <section className="flex flex-1 items-center justify-center lg:justify-end">
          <div
            className={cn(
              'auth-card-enter w-full max-w-lg rounded-2xl border border-[color-mix(in_oklch,var(--auth-border-subtle)_80%,transparent)] bg-white/95 p-6 shadow-[0_8px_40px_oklch(0.35_0.06_152/12%)] backdrop-blur-sm sm:p-8',
              cardClassName,
            )}
          >
            <GreenProBrand size="md" showWordmark className="mb-2" wordmarkClassName="text-lg" />
            {children}
          </div>
        </section>
      </div>

      <AuthPageFooter />
    </div>
  );
}
