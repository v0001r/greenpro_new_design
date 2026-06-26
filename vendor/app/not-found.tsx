import Link from "next/link";

function NotFoundIllustration() {
  return (
    <svg
      width="320"
      height="200"
      viewBox="0 0 320 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect x="56" y="30" width="208" height="140" rx="22" fill="#ECFDF3" />
      <path d="M140 64h62" stroke="#10B981" strokeWidth="8" strokeLinecap="round" />
      <path d="M118 90h84" stroke="#A7F3D0" strokeWidth="8" strokeLinecap="round" />
      <path d="M118 116h58" stroke="#A7F3D0" strokeWidth="8" strokeLinecap="round" />
      <rect x="88" y="48" width="132" height="104" rx="14" fill="white" stroke="#D1FAE5" strokeWidth="2" />
      <path d="M146 84h50" stroke="#10B981" strokeWidth="6" strokeLinecap="round" />
      <path d="M124 104h72" stroke="#6EE7B7" strokeWidth="6" strokeLinecap="round" />
      <path d="M124 124h46" stroke="#6EE7B7" strokeWidth="6" strokeLinecap="round" />
      <circle cx="100" cy="138" r="26" fill="white" stroke="#0F172A" strokeWidth="6" />
      <path d="M118 156l18 18" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
      <path d="M94 137h12m16 0h0" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
      <path d="M90 148c3.5 4 8 6 13 6s9.5-2 13-6" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Vendor 404: always light UI (no `dark:` variants) so system dark mode does not restyle this page. */
export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10 text-gray-900 [color-scheme:light]">
      <div className="w-full max-w-3xl rounded-2xl border border-gray-200 bg-white px-6 py-10 text-center shadow-sm">
        <div className="mb-8 flex justify-center">
          <NotFoundIllustration />
        </div>
        <p className="text-sm font-semibold tracking-wide text-emerald-600">ERROR 404</p>
        <h1 className="mt-2 text-4xl font-semibold text-gray-900">Page not found</h1>
        <p className="mt-4 text-xl text-gray-700">
          We&apos;ve looked everywhere but couldn&apos;t find the page you were looking for.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block text-xl font-medium text-[#315f86] underline underline-offset-2 hover:text-[#264a68]"
        >
          Go to Dashboard
        </Link>
      </div>
    </main>
  );
}
