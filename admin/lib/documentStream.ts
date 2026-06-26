export type DocumentProcessType = "initial" | "renewal";

export type DocumentStreamContext = {
  urnNo: string;
  processType?: DocumentProcessType;
  renewalCycleId?: string;
};

export type DocumentStreamQuery = DocumentStreamContext & {
  sectionKey: string;
  slotKey: string;
  subsectionKey?: string;
};

export type PaymentDocumentSlotKey = "proposalFile" | "chequeOrDdFile" | "tdsFile";

/** Sections where backend uses subsection as slot (single replace-only file per subsection). */
export const SINGLE_SLOT_DOCUMENT_SECTION_KEYS = new Set<string>([
  "raw_materials_elimination_of_ozone_depleting_global_warming_substances",
  "raw_materials_elimination_of_prohibited_flame",
  "raw_materials_elimination_of_prohibited_flame_solvents",
]);

/** Sections where backend versions by subsection + document tag (e.g. innovation tech/process/social). */
export const SUBSECTION_TAG_SLOT_SECTION_KEYS = new Set<string>(["process_innovation"]);

export function isSingleSlotDocumentSection(sectionKey: string): boolean {
  return SINGLE_SLOT_DOCUMENT_SECTION_KEYS.has(sectionKey.trim());
}

export function isSubsectionTagSlotSection(sectionKey: string): boolean {
  return SUBSECTION_TAG_SLOT_SECTION_KEYS.has(sectionKey.trim());
}

/** Certification tabs where backend versions by documentFormSubsection (not productDocumentId). */
export function isCertificationSubsectionSlotSection(sectionKey: string): boolean {
  const key = sectionKey.trim();
  if (!key || key === "payment") return false;
  if (isSubsectionTagSlotSection(key) || isSingleSlotDocumentSection(key)) return false;
  return (
    key.startsWith("product_") ||
    key.startsWith("process_") ||
    key.startsWith("raw_materials")
  );
}

/** Default subsection when API rows omit documentFormSubsection (must match backend slot keys). */
export function canonicalSubsectionForStream(
  sectionKey: string,
  subsection?: string | null,
  options?: { lifeCycleKind?: "assessment" | "implementation" },
): string {
  const raw = (subsection ?? "").trim().toLowerCase();
  const section = sectionKey.trim().toLowerCase();
  if (section === "product_performance") {
    if (!raw || raw === "product_performance") return "test_report_files";
    return raw;
  }
  if (raw) return raw;
  if (section === "process_waste_management") return "wm_supporting_documents";
  if (section === "process_life_cycle_approach") {
    return options?.lifeCycleKind === "implementation"
      ? "life_cycle_implementation_documents"
      : "life_cycle_assesment_reports";
  }
  if (section === "process_innovation") return "innovation_implementation_documents";
  return "default";
}

export function buildStreamQueryForCertificationDoc(
  doc: {
    productDocumentId?: number;
    product_document_id?: number;
    documentForm?: string;
    document_form?: string;
    documentFormSubsection?: string;
    document_form_subsection?: string;
    documentTag?: string | null;
    document_tag?: string | null;
  },
  ctx: DocumentStreamContext,
  options: {
    sectionKey: string;
    subsectionOverride?: string;
    lifeCycleKind?: "assessment" | "implementation";
    singleSlotSubsection?: boolean;
  },
): DocumentStreamQuery | null {
  const productDocumentId = Number(doc.productDocumentId ?? doc.product_document_id);
  if (!Number.isFinite(productDocumentId) || productDocumentId <= 0) return null;
  const sectionKey = options.sectionKey.trim();
  const subsection = canonicalSubsectionForStream(
    sectionKey,
    options.subsectionOverride ?? doc.documentFormSubsection ?? doc.document_form_subsection,
    { lifeCycleKind: options.lifeCycleKind },
  );
  return buildDocumentStreamQuery(
    {
      productDocumentId,
      documentForm: (doc.documentForm || doc.document_form || sectionKey).trim(),
      documentFormSubsection: subsection,
      documentTag: doc.documentTag ?? doc.document_tag ?? null,
    },
    ctx,
    {
      sectionKey,
      singleSlotSubsection:
        options.singleSlotSubsection ?? isSingleSlotDocumentSection(sectionKey),
    },
  );
}

export function slotKeyFromSubsectionAndTag(
  subsection?: string | null,
  tag?: string | null,
): string {
  const sub = subsection?.trim() || "default";
  const t = tag?.trim() || "tech";
  return `${sub}__${t}`;
}

export function streamQueryFromProductDocument(
  doc: {
    productDocumentId: number;
    documentForm: string;
    documentFormSubsection?: string;
    documentTag?: string | null;
  },
  ctx: DocumentStreamContext,
  options?: { singleSlotSubsection?: boolean },
): DocumentStreamQuery {
  const sectionKey = doc.documentForm.trim();
  const useSubsectionTagSlot = isSubsectionTagSlotSection(sectionKey);
  const useSubsectionSlot =
    options?.singleSlotSubsection === true ||
    isSingleSlotDocumentSection(sectionKey) ||
    isCertificationSubsectionSlotSection(sectionKey);
  const canonicalSubsection = canonicalSubsectionForStream(
    sectionKey,
    doc.documentFormSubsection,
  );
  let slotKey: string;
  if (useSubsectionTagSlot) {
    slotKey = slotKeyFromSubsectionAndTag(canonicalSubsection, doc.documentTag);
  } else if (useSubsectionSlot) {
    slotKey = canonicalSubsection || "default";
  } else {
    slotKey = String(doc.productDocumentId);
  }
  return {
    urnNo: ctx.urnNo,
    processType: ctx.processType ?? "initial",
    renewalCycleId: ctx.renewalCycleId,
    sectionKey,
    subsectionKey: canonicalSubsection || undefined,
    slotKey,
  };
}

export function streamQueryDedupeKey(query: DocumentStreamQuery): string {
  return [
    query.urnNo,
    query.processType ?? "initial",
    query.renewalCycleId ?? "",
    query.sectionKey,
    query.subsectionKey ?? "",
    query.slotKey,
  ].join("|");
}

type UrnDocRowWithStream = {
  streamQuery?: DocumentStreamQuery | null;
  productDocumentId?: number | null;
};

/** Keep the newest row per version stream (highest productDocumentId). */
export function dedupeUrnDocRowsByStream<T extends UrnDocRowWithStream>(rows: T[]): T[] {
  const latestByStream = new Map<string, T>();
  const withoutStream: T[] = [];

  for (const row of rows) {
    if (!row.streamQuery) {
      withoutStream.push(row);
      continue;
    }
    const key = streamQueryDedupeKey(row.streamQuery);
    const prev = latestByStream.get(key);
    const currId = Number(row.productDocumentId ?? 0);
    const prevId = Number(prev?.productDocumentId ?? 0);
    if (!prev || currId >= prevId) {
      latestByStream.set(key, row);
    }
  }

  return [...withoutStream, ...latestByStream.values()];
}

export function paymentStreamSubsectionKey(paymentType?: string | null): string | undefined {
  const t = String(paymentType ?? "").trim().toLowerCase();
  if (t === "registration" || t === "certification" || t === "renew") {
    return t;
  }
  return undefined;
}

export function streamQueryFromPaymentFile(
  payment: { paymentType?: string; urnNo?: string },
  slotKey: PaymentDocumentSlotKey,
  ctx: Pick<DocumentStreamContext, "urnNo" | "renewalCycleId">,
): DocumentStreamQuery {
  const paymentType = String(payment.paymentType ?? "").toLowerCase();
  const processType: DocumentProcessType = paymentType === "renew" ? "renewal" : "initial";
  const subsectionKey = paymentStreamSubsectionKey(paymentType);
  return {
    urnNo: (payment.urnNo || ctx.urnNo).trim(),
    processType,
    renewalCycleId: ctx.renewalCycleId,
    sectionKey: "payment",
    subsectionKey,
    slotKey,
  };
}

export function buildDocumentStreamQuery(
  liveRow: {
    productDocumentId?: number;
    documentForm?: string;
    document_form?: string;
    documentFormSubsection?: string;
    document_form_subsection?: string;
    documentTag?: string | null;
    document_tag?: string | null;
  },
  ctx: DocumentStreamContext,
  options?: { sectionKey?: string; singleSlotSubsection?: boolean },
): DocumentStreamQuery | null {
  const sectionKey = (options?.sectionKey || liveRow.documentForm || liveRow.document_form || "").trim();
  if (!sectionKey) return null;
  const productDocumentId = Number(
    liveRow.productDocumentId ?? (liveRow as { product_document_id?: number }).product_document_id,
  );
  if (!Number.isFinite(productDocumentId) || productDocumentId <= 0) return null;
  const subsection = (liveRow.documentFormSubsection || liveRow.document_form_subsection || "").trim();
  const documentTag = liveRow.documentTag ?? liveRow.document_tag ?? null;
  return streamQueryFromProductDocument(
    {
      productDocumentId,
      documentForm: sectionKey,
      documentFormSubsection: subsection || undefined,
      documentTag,
    },
    ctx,
    {
      singleSlotSubsection:
        options?.singleSlotSubsection ?? isSingleSlotDocumentSection(sectionKey),
    },
  );
}
