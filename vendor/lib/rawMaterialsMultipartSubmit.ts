import api from '@/utils/api';

export function fileListFromPayload(multi: File[] | undefined, single: File | null | undefined): File[] {
  if (multi && multi.length > 0) return multi;
  if (single) return [single];
  return [];
}

export const RAW_MATERIALS_MULTIPART_HEADERS = {
  'Content-Type': 'multipart/form-data',
} as const;

export function appendOneMultipartFile(
  form: FormData,
  fileField: string,
  nameField: string,
  file: File | null | undefined,
  legacyNameWhenNoFile?: string
): void {
  if (file) {
    form.append(fileField, file);
    form.append(nameField, file.name);
  } else if (legacyNameWhenNoFile) {
    form.append(nameField, legacyNameWhenNoFile);
  }
}

/**
 * Backends using `FileInterceptor` accept one file per request. When the vendor selects
 * multiple documents, POST once per file with the same metadata fields each time.
 */
export async function postRawMaterialsOneFilePerRequest(
  postForm: (form: FormData) => Promise<unknown>,
  files: File[],
  buildForm: (form: FormData, file: File | null, index: number, total: number) => void
): Promise<unknown> {
  if (files.length === 0) {
    const form = new FormData();
    buildForm(form, null, 0, 0);
    return postForm(form);
  }

  let lastResponse: unknown;
  for (let i = 0; i < files.length; i++) {
    const form = new FormData();
    buildForm(form, files[i], i, files.length);
    lastResponse = await postForm(form);
  }
  return lastResponse;
}

export function rawMaterialsMultipartPost(url: string, form: FormData) {
  return api.post(url, form, { headers: RAW_MATERIALS_MULTIPART_HEADERS });
}

/** @deprecated Prefer postRawMaterialsOneFilePerRequest for file uploads. */
export function appendMultipartFiles(
  form: FormData,
  fileField: string,
  nameField: string,
  multi: File[] | undefined,
  single: File | null | undefined,
  legacyNameWhenNoFiles?: string
): void {
  const list = fileListFromPayload(multi, single);
  if (list.length > 0) {
    list.forEach((f) => form.append(fileField, f));
    form.append(nameField, list.map((f) => f.name).join(','));
  } else if (legacyNameWhenNoFiles) {
    form.append(nameField, legacyNameWhenNoFiles);
  }
}
