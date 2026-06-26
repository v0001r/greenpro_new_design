import { GreenProLogo } from '@/components/brand/greenpro-brand';

export function AuthPageFooter() {
  return (
    <footer className="border-t border-gray-200/80 px-4 py-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
        <p className="inline-flex items-center gap-2">
          <GreenProLogo size="xs" />
          © {new Date().getFullYear()} GreenPro. All rights reserved.
        </p>
        <p>Designed for clarity, security, and ease of use.</p>
      </div>
    </footer>
  );
}
