import { describe, expect, it, vi } from 'vitest';
import {
  appendOneMultipartFile,
  fileListFromPayload,
  postRawMaterialsOneFilePerRequest,
} from './rawMaterialsMultipartSubmit';

describe('fileListFromPayload', () => {
  it('prefers multi array over single file', () => {
    const a = new File(['a'], 'a.pdf');
    const b = new File(['b'], 'b.pdf');
    expect(fileListFromPayload([a, b], null)).toEqual([a, b]);
  });
});

describe('postRawMaterialsOneFilePerRequest', () => {
  it('posts once per file with shared metadata', async () => {
    const f1 = new File(['1'], 'one.pdf');
    const f2 = new File(['2'], 'two.pdf');
    const postForm = vi.fn(async () => ({ ok: true }));
    const urnValues: string[] = [];

    await postRawMaterialsOneFilePerRequest(postForm, [f1, f2], (form, file) => {
      form.append('urnNo', 'URN-1');
      urnValues.push(form.get('urnNo') as string);
      if (file) form.append('docFile', file);
    });

    expect(postForm).toHaveBeenCalledTimes(2);
    expect(urnValues).toEqual(['URN-1', 'URN-1']);
    const firstForm = postForm.mock.calls[0][0] as FormData;
    const secondForm = postForm.mock.calls[1][0] as FormData;
    expect(firstForm.get('docFile')).toBe(f1);
    expect(secondForm.get('docFile')).toBe(f2);
  });

  it('posts once when there are no files', async () => {
    const postForm = vi.fn(async () => ({ ok: true }));
    await postRawMaterialsOneFilePerRequest(postForm, [], (form) => {
      form.append('urnNo', 'URN-1');
    });
    expect(postForm).toHaveBeenCalledTimes(1);
  });
});

describe('appendOneMultipartFile', () => {
  it('appends file and name fields', () => {
    const form = new FormData();
    const file = new File(['x'], 'report.pdf');
    appendOneMultipartFile(form, 'supportingFile', 'supportingFileName', file);
    expect(form.get('supportingFile')).toBe(file);
    expect(form.get('supportingFileName')).toBe('report.pdf');
  });
});
