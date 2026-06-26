'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import CertificatePreview from '@/components/certified-products/CertificatePreview';
import { certificatePreviewFieldsFromSearchParams } from '@/lib/vendorCertificateHtml';

function CertificateHtmlPreviewContent() {
  const searchParams = useSearchParams();
  const fields = certificatePreviewFieldsFromSearchParams(searchParams);

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <CertificatePreview
        productName={fields.productName}
        eoiNo={fields.eoiNo}
        manufacturerName={fields.manufacturerName}
        validDate={fields.validDate}
        className="mx-auto max-w-[920px] shadow-md"
      />
    </div>
  );
}

export default function CertificateHtmlPreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-100 p-8 text-gray-600">
          Loading certificate preview…
        </div>
      }
    >
      <CertificateHtmlPreviewContent />
    </Suspense>
  );
}
