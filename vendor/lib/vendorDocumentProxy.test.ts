import { describe, expect, it } from 'vitest';
import { getBackendOrigin, resolveVendorDocumentProxyAttempts } from './vendorDocumentProxy';

describe('resolveVendorDocumentProxyAttempts', () => {
  it('tries CloudFront direct first, then backend with auth', () => {
    const backendOrigin = getBackendOrigin();
    const cdn =
      'https://d1y07fzjw65c2j.cloudfront.net/uploads/urns/URN_1/assessment_reports/file.pdf';
    const result = resolveVendorDocumentProxyAttempts(cdn);
    expect(result).toEqual([
      { target: cdn, forwardAuth: false },
      {
        target: `${backendOrigin}/uploads/urns/URN_1/assessment_reports/file.pdf`,
        forwardAuth: true,
      },
    ]);
  });

  it('accepts relative upload paths via backend only', () => {
    const backendOrigin = getBackendOrigin();
    const result = resolveVendorDocumentProxyAttempts('/uploads/urns/URN_1/report.pdf');
    expect(result).toEqual([
      {
        target: `${backendOrigin}/uploads/urns/URN_1/report.pdf`,
        forwardAuth: true,
      },
    ]);
  });

  it('rejects non-upload URLs', () => {
    expect(resolveVendorDocumentProxyAttempts('https://example.com/other/file.pdf')).toBeNull();
  });
});
