import { describe, expect, it } from 'vitest';
import {
  CERTIFIED_PRODUCT_IMAGE_DIMENSION_MSG,
  CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG,
  CERTIFIED_PRODUCT_IMAGE_REQUIRED_MSG,
  getCertifiedProductImageDimensionError,
  getCertifiedProductImageFormatError,
  getCertifiedProductImagePresenceError,
} from './certifiedProductImageValidation';

function fileOf(parts: Partial<{ name: string; type: string }>): File {
  const blob = new Blob([new Uint8Array(8)], {
    type: parts.type ?? 'image/png',
  });
  return new File([blob], parts.name ?? 'test.png', { type: parts.type ?? 'image/png' });
}

describe('getCertifiedProductImagePresenceError', () => {
  it('requires an image when there is no new file and no existing image', () => {
    expect(
      getCertifiedProductImagePresenceError({
        newImageFile: null,
        existingImageResolvedUrl: null,
      })
    ).toBe(CERTIFIED_PRODUCT_IMAGE_REQUIRED_MSG);
  });

  it('allows a new file or an existing stored image', () => {
    expect(
      getCertifiedProductImagePresenceError({
        newImageFile: fileOf({ name: 'photo.jpg', type: 'image/jpeg' }),
        existingImageResolvedUrl: null,
      })
    ).toBeUndefined();
    expect(
      getCertifiedProductImagePresenceError({
        newImageFile: null,
        existingImageResolvedUrl: 'https://example.com/a.png',
      })
    ).toBeUndefined();
  });
});

describe('getCertifiedProductImageFormatError', () => {
  it('rejects PDF and WEBP', () => {
    expect(
      getCertifiedProductImageFormatError(fileOf({ name: 'doc.pdf', type: 'application/pdf' }))
    ).toBe(CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG);
    expect(
      getCertifiedProductImageFormatError(fileOf({ name: 'photo.webp', type: 'image/webp' }))
    ).toBe(CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG);
  });

  it('allows jpg, jpeg, and png', () => {
    expect(
      getCertifiedProductImageFormatError(fileOf({ name: 'photo.jpg', type: 'image/jpeg' }))
    ).toBeUndefined();
    expect(
      getCertifiedProductImageFormatError(fileOf({ name: 'photo.jpeg', type: 'image/jpeg' }))
    ).toBeUndefined();
    expect(
      getCertifiedProductImageFormatError(fileOf({ name: 'photo.png', type: 'image/png' }))
    ).toBeUndefined();
  });
});

describe('getCertifiedProductImageDimensionError', () => {
  it('requires exact 300x300 pixels', () => {
    expect(getCertifiedProductImageDimensionError(300, 300)).toBeUndefined();
    expect(getCertifiedProductImageDimensionError(299, 300)?.startsWith(CERTIFIED_PRODUCT_IMAGE_DIMENSION_MSG)).toBe(
      true
    );
    expect(getCertifiedProductImageDimensionError(300, 301)?.startsWith(CERTIFIED_PRODUCT_IMAGE_DIMENSION_MSG)).toBe(
      true
    );
  });
});
