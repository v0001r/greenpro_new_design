/** Standard document upload formats for vendor URN / payment / proposal flows. */

export const STANDARD_DOCUMENT_EXTENSIONS = [
  '.pdf',
  '.xls',
  '.xlsx',
] as const;

export const STANDARD_DOCUMENT_USER_MESSAGE =
  'Only PDF and Excel files are allowed';

export const STANDARD_DOCUMENT_UPLOAD_HINT =
  'Allowed: PDF and Excel (.xls, .xlsx).';

export const STANDARD_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
] as const;

export const STANDARD_DOCUMENT_ACCEPT_STRING = [
  ...STANDARD_DOCUMENT_EXTENSIONS,
  ...STANDARD_DOCUMENT_MIME_TYPES,
].join(',');

export type StandardDocumentDropzoneAccept = {
  mimeTypes: readonly string[];
  extensions: readonly string[];
};

export const STANDARD_DOCUMENT_DROPZONE_ACCEPT: StandardDocumentDropzoneAccept = {
  mimeTypes: STANDARD_DOCUMENT_MIME_TYPES,
  extensions: STANDARD_DOCUMENT_EXTENSIONS,
};

const BLOCKED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.bmp',
  '.svg',
  '.doc',
  '.docx',
  '.csv',
  '.zip',
  '.rar',
  '.7z',
  '.exe',
  '.js',
  '.txt',
]);

function fileExtensionLower(name: string): string {
  const n = name.trim().toLowerCase();
  const dot = n.lastIndexOf('.');
  if (dot < 0) return '';
  return n.slice(dot);
}

function isArchiveLike(file: File): boolean {
  const ext = fileExtensionLower(file.name);
  if (ext === '.zip' || ext === '.rar' || ext === '.7z') return true;
  const mt = (file.type || '').toLowerCase();
  return (
    mt === 'application/zip' ||
    mt === 'application/x-zip-compressed' ||
    mt === 'multipart/x-zip' ||
    mt === 'application/x-rar-compressed' ||
    mt === 'application/x-7z-compressed'
  );
}

export function isStandardDocumentFileName(fileName: string): boolean {
  const ext = fileExtensionLower(fileName);
  return (STANDARD_DOCUMENT_EXTENSIONS as readonly string[]).includes(ext);
}

/** Strict client-side check (extension + MIME). Use in file inputs and Dropzone `validateFile`. */
export function isStandardDocumentFileAllowed(file: File): boolean {
  if (!file?.name?.trim()) return false;
  if (file.name.endsWith('/') || file.name.endsWith('\\')) return false;
  if (isArchiveLike(file)) return false;

  const ext = fileExtensionLower(file.name);
  if (BLOCKED_EXTENSIONS.has(ext)) return false;
  if (!(STANDARD_DOCUMENT_EXTENSIONS as readonly string[]).includes(ext)) return false;

  const mt = (file.type || '').toLowerCase().trim();
  if (!mt || mt === 'application/octet-stream') return true;

  if (ext === '.pdf') return mt.includes('pdf');
  if (ext === '.xls') {
    return mt.includes('excel') || mt.includes('spreadsheet') || mt.includes('ms-excel');
  }
  if (ext === '.xlsx') {
    return mt.includes('spreadsheetml') || mt.includes('spreadsheet') || mt.includes('excel');
  }

  return false;
}

export function filterStandardDocumentFiles(files: File[]): {
  allowed: File[];
  rejected: File[];
} {
  const allowed: File[] = [];
  const rejected: File[] = [];
  for (const f of files) {
    if (isStandardDocumentFileAllowed(f)) allowed.push(f);
    else rejected.push(f);
  }
  return { allowed, rejected };
}

/** Returns user-facing error message, or undefined when valid. */
export function getStandardDocumentFileError(file: File | null | undefined): string | undefined {
  if (!file) return undefined;
  return isStandardDocumentFileAllowed(file) ? undefined : STANDARD_DOCUMENT_USER_MESSAGE;
}
