import { describe, expect, it } from 'vitest';
import {
  buildDocumentStreamQuery,
  buildStreamQueryForCertificationDoc,
  isSingleSlotDocumentSection,
  streamQueryFromPaymentFile,
  streamQueryFromProductDocument,
} from './documentStream';

describe('documentStream', () => {
  const ctx = { urnNo: 'URN-1', processType: 'initial' as const };

  it('uses subsection slot for product design eco-vision uploads', () => {
    const q = streamQueryFromProductDocument(
      {
        productDocumentId: 42,
        documentForm: 'product_design',
        documentFormSubsection: 'eco_vision_upload',
      },
      ctx,
    );
    expect(q.slotKey).toBe('eco_vision_upload');
    expect(q.sectionKey).toBe('product_design');
    expect(q.subsectionKey).toBe('eco_vision_upload');
  });

  it('uses subsection slot for single-slot sections', () => {
    expect(isSingleSlotDocumentSection('raw_materials_elimination_of_prohibited_flame')).toBe(true);
    const q = streamQueryFromProductDocument(
      {
        productDocumentId: 99,
        documentForm: 'raw_materials_elimination_of_prohibited_flame',
        documentFormSubsection: 'supporting_documents',
      },
      ctx,
    );
    expect(q.slotKey).toBe('supporting_documents');
  });

  it('builds payment stream query', () => {
    const q = streamQueryFromPaymentFile({ paymentType: 'renew', urnNo: 'URN-1' }, 'proposalFile', ctx);
    expect(q.sectionKey).toBe('payment');
    expect(q.slotKey).toBe('proposalFile');
    expect(q.processType).toBe('renewal');
    expect(q.subsectionKey).toBe('renew');
  });

  it('keeps registration and certification payment files on separate version streams', () => {
    const reg = streamQueryFromPaymentFile(
      { paymentType: 'registration', urnNo: 'URN-1' },
      'tdsFile',
      ctx,
    );
    const cert = streamQueryFromPaymentFile(
      { paymentType: 'certification', urnNo: 'URN-1' },
      'tdsFile',
      ctx,
    );
    expect(reg.subsectionKey).toBe('registration');
    expect(cert.subsectionKey).toBe('certification');
    expect(reg.slotKey).toBe(cert.slotKey);
    expect(reg.subsectionKey).not.toBe(cert.subsectionKey);
  });

  it('returns null when productDocumentId missing', () => {
    expect(
      buildDocumentStreamQuery({ documentForm: 'product_design' }, ctx, { sectionKey: 'product_design' }),
    ).toBeNull();
  });

  it('uses subsection+tag slot for process innovation', () => {
    const q = streamQueryFromProductDocument(
      {
        productDocumentId: 10,
        documentForm: 'process_innovation',
        documentFormSubsection: 'innovation_implementation_documents',
        documentTag: 'tech',
      },
      ctx,
    );
    expect(q.slotKey).toBe('innovation_implementation_documents__tech');
  });

  it('defaults waste management stream slot when subsection is missing', () => {
    const q = buildStreamQueryForCertificationDoc(
      {
        productDocumentId: 55,
        documentForm: 'process_waste_management',
      },
      ctx,
      { sectionKey: 'process_waste_management' },
    );
    expect(q?.slotKey).toBe('wm_supporting_documents');
  });
});
