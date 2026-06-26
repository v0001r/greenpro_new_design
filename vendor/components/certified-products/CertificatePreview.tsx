'use client';

import { useMemo } from 'react';
import {
  getFilledCertificateHtml,
  type CertificatePreviewFields,
} from '@/lib/vendorCertificateHtml';

export type CertificatePreviewProps = CertificatePreviewFields & {
  className?: string;
  title?: string;
};

export default function CertificatePreview({
  productName,
  eoiNo,
  manufacturerName,
  validDate,
  className = '',
  title = 'Certificate Preview',
}: CertificatePreviewProps) {
  const srcDoc = useMemo(
    () =>
      getFilledCertificateHtml({
        productName,
        eoiNo,
        manufacturerName,
        validDate,
      }),
    [productName, eoiNo, manufacturerName, validDate]
  );

  return (
    <iframe
      title={title}
      srcDoc={srcDoc}
      className={`h-[820px] w-full rounded-lg border border-gray-200 bg-white ${className}`.trim()}
      sandbox="allow-same-origin"
    />
  );
}
