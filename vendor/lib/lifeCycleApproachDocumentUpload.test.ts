import { describe, expect, it } from 'vitest';
import {
  collectExistingLcaDocumentFileNames,
  isLcaAssessmentDocument,
  isLcaImplementationDocument,
  resolveLcaSubmitFileNames,
} from './lifeCycleApproachDocumentUpload';

describe('lifeCycleApproachDocumentUpload', () => {
  const assessmentDoc = {
    productDocumentId: 1,
    documentForm: 'process_life_cycle_approach',
    documentFormSubsection: 'life_cycle_assesment_reports',
    documentOriginalName: 'lca-report.pdf',
  };

  const implementationDoc = {
    productDocumentId: 2,
    documentForm: 'process_life_cycle_approach',
    documentFormSubsection: 'life_cycle_implementation_documents',
    documentOriginalName: 'supporting.pdf',
  };

  const legacyDoc = {
    productDocumentId: 3,
    documentForm: 'process_life_cycle_approach',
    documentFormSubsection: '',
    documentOriginalName: 'legacy.pdf',
  };

  it('routes assessment and implementation documents to separate buckets', () => {
    expect(isLcaAssessmentDocument(assessmentDoc)).toBe(true);
    expect(isLcaImplementationDocument(assessmentDoc)).toBe(false);
    expect(isLcaAssessmentDocument(implementationDoc)).toBe(false);
    expect(isLcaImplementationDocument(implementationDoc)).toBe(true);
  });

  it('treats legacy empty subsection docs as assessment-only', () => {
    expect(isLcaAssessmentDocument(legacyDoc)).toBe(true);
    expect(isLcaImplementationDocument(legacyDoc)).toBe(false);
  });

  it('preserves existing assessment names when saving only implementation uploads', () => {
    const pendingDeletes = new Set<number>();
    const implFile = new File(['x'], 'new-support.pdf', { type: 'application/pdf' });
    const result = resolveLcaSubmitFileNames(
      [assessmentDoc, implementationDoc],
      pendingDeletes,
      [],
      [implFile]
    );
    expect(result.assessmentFileName).toBe('lca-report.pdf');
    expect(result.implementationFileName).toBe('new-support.pdf');
  });

  it('preserves existing implementation names when saving only assessment uploads', () => {
    const pendingDeletes = new Set<number>();
    const reportFile = new File(['x'], 'new-report.pdf', { type: 'application/pdf' });
    const result = resolveLcaSubmitFileNames(
      [assessmentDoc, implementationDoc],
      pendingDeletes,
      [reportFile],
      []
    );
    expect(result.assessmentFileName).toBe('new-report.pdf');
    expect(result.implementationFileName).toBe('supporting.pdf');
  });

  it('excludes pending-delete ids from preserved names', () => {
    const names = collectExistingLcaDocumentFileNames(
      [assessmentDoc, implementationDoc],
      'assessment',
      new Set([1])
    );
    expect(names).toBe('');
  });
});
