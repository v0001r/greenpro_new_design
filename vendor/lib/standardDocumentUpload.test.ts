import { describe, expect, it } from 'vitest';
import {
  isStandardDocumentFileAllowed,
  isStandardDocumentFileName,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from './standardDocumentUpload';

const file = (name: string, type = 'application/octet-stream') =>
  new File(['x'], name, { type });

describe('standardDocumentUpload', () => {
  it('accepts PDF and Excel formats', () => {
    for (const name of ['doc.pdf', 'sheet.xls', 'sheet.xlsx']) {
      expect(isStandardDocumentFileAllowed(file(name))).toBe(true);
      expect(isStandardDocumentFileName(name)).toBe(true);
    }
  });

  it('rejects images, Word, and other unsupported formats', () => {
    for (const name of [
      'scan.jpg',
      'scan.jpeg',
      'scan.png',
      'notes.doc',
      'notes.docx',
      'data.csv',
      'archive.zip',
      'archive.rar',
      'run.exe',
      'script.js',
    ]) {
      expect(isStandardDocumentFileAllowed(file(name))).toBe(false);
      expect(isStandardDocumentFileName(name)).toBe(false);
    }
  });

  it('exports the standard validation message', () => {
    expect(STANDARD_DOCUMENT_USER_MESSAGE).toBe('Only PDF and Excel files are allowed');
  });
});
