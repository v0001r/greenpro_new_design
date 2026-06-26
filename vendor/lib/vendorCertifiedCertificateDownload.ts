import axios from 'axios';
import { PDFDocument } from 'pdf-lib';
import api from '@/utils/api';
import { vendorPath } from '@/lib/publicPath';
import { runWithVendorFormBusy } from '@/lib/vendorFormBusyStore';
import {
  getCertificateDownloadUrl,
  getCertificateLocationForProduct,
  getCertificateLocationsForProduct,
  getCertificateZipDownloadUrl,
  getCertifiedEoiNo,
  getCertifiedProductMongoId,
  getManufacturingUnitsCount,
  getPlantCertificatesListUrl,
  formatPlantCertificateLocation,
} from '@/lib/vendorCertifiedProducts';
import type { EOIProduct } from '@/services/product.service';

export type CertificateDownloadTemplateParams = {
  productName?: string;
  eoiNo?: string;
  manufacturerName?: string;
  location?: string;
  validDate?: string;
};

export type DownloadAuthenticatedFileOptions = {
  fallbackName: string;
  params?: Record<string, string>;
};

export type EoiPlantCertificate = {
  plantId: string;
  plantName: string;
  downloadPath: string;
};

export type CertificatePlantOption = {
  plantId: string;
  plantName: string;
  location: string;
  downloadPath?: string;
};

export function vendorEoiCertificateDownloadPath(productMongoId: string): string {
  return `/products/certificates/eoi/${encodeURIComponent(productMongoId.trim())}`;
}

export function vendorEoiCertificateZipDownloadPath(productMongoId: string): string {
  return `${vendorEoiCertificateDownloadPath(productMongoId)}?format=zip`;
}

export function vendorEoiPlantCertificatesListPath(productMongoId: string): string {
  return `/products/certificates/eoi/${encodeURIComponent(productMongoId.trim())}/plants`;
}

export function vendorEoiPlantCertificateDownloadPath(
  productMongoId: string,
  plantId: string
): string {
  return `/products/certificates/eoi/${encodeURIComponent(productMongoId.trim())}/plants/${encodeURIComponent(plantId.trim())}`;
}

export function vendorUrnCertificatesPdfDownloadPath(urnNo: string): string {
  return `/products/certificates/urn/${encodeURIComponent(urnNo.trim())}/download`;
}

export function resolveCertificateRequestPath(urlOrPath: string): string {
  const raw = String(urlOrPath ?? '').trim();
  if (!raw) return raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      return `${u.pathname}${u.search}`;
    } catch {
      return raw;
    }
  }
  return raw.startsWith('/') ? raw : `/${raw}`;
}

function parseDownloadFileName(disposition: string | undefined, fallback: string): string {
  const raw = String(disposition ?? '');
  const starMatch = raw.match(/filename\*\s*=\s*(?:[A-Za-z0-9_-]+'')?([^;]+)/i);
  const normalMatch = raw.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);
  const picked = starMatch?.[1] ?? normalMatch?.[1] ?? normalMatch?.[2];
  if (!picked) return fallback;
  const candidate = String(picked).trim().replace(/^["']|["']$/g, '');
  if (!candidate) return fallback;
  try {
    return decodeURIComponent(candidate);
  } catch {
    return candidate || fallback;
  }
}

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function appendTemplateParams(
  params: URLSearchParams,
  values?: CertificateDownloadTemplateParams
): void {
  if (!values) return;
  const entries: Array<[keyof CertificateDownloadTemplateParams, string | undefined]> = [
    ['productName', values.productName],
    ['eoiNo', values.eoiNo],
    ['manufacturerName', values.manufacturerName],
    ['location', values.location],
    ['validDate', values.validDate],
  ];
  for (const [key, raw] of entries) {
    const value = String(raw ?? '').trim();
    if (value) params.set(key, value);
  }
}

/** Authenticated blob download (JWT via axios api client). */
export async function downloadAuthenticatedFile(
  urlOrPath: string,
  options: DownloadAuthenticatedFileOptions
): Promise<void> {
  const path = resolveCertificateRequestPath(urlOrPath);
  if (!path) throw new Error('Certificate download URL is missing.');

  const response = await api.get(path, {
    responseType: 'blob',
    params: options.params,
  });

  const headers = response.headers as Record<string, string | undefined>;
  const disposition = String(headers['content-disposition'] || '');
  const contentType = String(headers['content-type'] || 'application/octet-stream');
  const fileName = parseDownloadFileName(disposition, options.fallbackName);
  const blob = new Blob([response.data], { type: contentType });
  triggerBrowserDownload(blob, fileName);
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function str(value: unknown): string {
  return value == null ? '' : String(value).trim();
}

function parsePlantCertificateRow(raw: unknown): EoiPlantCertificate | null {
  const row = record(raw);
  const plantId = str(row.plantId ?? row.plant_id ?? row.id ?? row._id);
  const downloadPath = str(
    row.downloadPath ?? row.download_path ?? row.downloadUrl ?? row.download_url ?? row.url
  );
  if (!plantId || !downloadPath) return null;
  return {
    plantId,
    plantName: str(row.plantName ?? row.plant_name ?? row.name) || plantId,
    downloadPath,
  };
}

export async function fetchEoiPlantCertificates(
  product: EOIProduct | string,
  listUrl?: string
): Promise<EoiPlantCertificate[]> {
  const productId = typeof product === 'string' ? product : getCertifiedProductMongoId(product);
  const path = listUrl
    ? resolveCertificateRequestPath(listUrl)
    : productId
      ? vendorEoiPlantCertificatesListPath(productId)
      : '';
  if (!path) return [];

  const raw = await api.get(path);
  const body = record(raw);
  const data = body.data ?? raw;
  const list = Array.isArray(data)
    ? data
    : Array.isArray(body.plants)
      ? body.plants
      : Array.isArray(record(data).plants)
        ? record(data).plants
        : Array.isArray(record(data).items)
          ? record(data).items
          : [];

  return list
    .map(parsePlantCertificateRow)
    .filter((row): row is EoiPlantCertificate => !!row);
}

export async function downloadEoiPlantCertificate(
  product: EOIProduct | string,
  plant: Pick<EoiPlantCertificate, 'plantId' | 'downloadPath'>,
  options?: { fallbackName?: string }
): Promise<void> {
  const productId = typeof product === 'string' ? product : getCertifiedProductMongoId(product);
  const eoiNo = typeof product === 'string' ? '' : getCertifiedEoiNo(product);
  const path =
    plant.downloadPath ||
    (productId ? vendorEoiPlantCertificateDownloadPath(productId, plant.plantId) : '');
  const safePlant = str(plant.plantName) || plant.plantId;
  const fallback =
    options?.fallbackName ||
    (eoiNo && eoiNo !== '—'
      ? `GreenPro_Certificate_${eoiNo}_${safePlant}.pdf`
      : `greenpro-certificate-${safePlant}.pdf`);

  await downloadAuthenticatedFile(path, { fallbackName: fallback });
}

export type DownloadVendorEoiCertificateOptions = {
  locations?: string[];
  format?: 'pdf' | 'zip';
  fallbackName?: string;
};

/** PDF with GreenPro certificate design, or ZIP (`format=zip`) from backend. */
export async function downloadVendorEoiCertificate(
  productMongoId: string,
  values?: CertificateDownloadTemplateParams,
  options?: DownloadVendorEoiCertificateOptions,
): Promise<void> {
  return runWithVendorFormBusy(async () => {
  const productId = String(productMongoId ?? '').trim();
  const format = options?.format ?? 'pdf';
  const eoi = String(values?.eoiNo ?? '').trim();

  if (format === 'zip') {
    if (!productId) throw new Error('Product id is missing for this certified row.');
    const zipPath = vendorEoiCertificateZipDownloadPath(productId);
    await downloadAuthenticatedFile(zipPath, {
      fallbackName:
        options?.fallbackName ||
        (eoi && eoi !== '—' ? `GreenPro_Certificates_${eoi}.zip` : 'greenpro-certificates.zip'),
    });
    return;
  }

  const resolvedLocations = (options?.locations ?? [])
    .map((location) => String(location ?? '').trim())
    .filter(Boolean);
  const locations =
    resolvedLocations.length > 0
      ? resolvedLocations
      : values?.location?.trim()
        ? [values.location.trim()]
        : [''];

  if (locations.length === 1) {
    const url = buildCertificatePreviewDownloadUrl({
      ...values,
      location: locations[0] || undefined,
    });
    const response = await fetch(url, { credentials: 'include' });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(errText || 'Certificate download failed');
    }
    const disposition = response.headers.get('content-disposition') || '';
    const fileName = parseDownloadFileName(
      disposition,
      options?.fallbackName || certificateDownloadFileName(eoi, 1),
    );
    const blob = await response.blob();
    triggerBrowserDownload(blob, fileName);
    return;
  }

  const templateParamsList = locations.map((location) => ({
    ...values,
    location: location || undefined,
  }));
  const blob = await mergeCertificateTemplatePdfs(templateParamsList);
  triggerBrowserDownload(
    blob,
    options?.fallbackName || certificateDownloadFileName(eoi, locations.length),
  );
  });
}

/** Backend merged PDF/ZIP when product row includes a download URL. */
export async function downloadVendorEoiCertificateFromApi(
  product: EOIProduct | string,
  options?: Pick<DownloadVendorEoiCertificateOptions, 'format' | 'fallbackName'>,
): Promise<void> {
  const productId = typeof product === 'string' ? product.trim() : getCertifiedProductMongoId(product);
  if (!productId) throw new Error('Product id is missing for this certified row.');

  const eoiNo = typeof product === 'string' ? '' : getCertifiedEoiNo(product);
  const format = options?.format ?? 'pdf';

  let downloadPath = '';
  if (typeof product !== 'string') {
    downloadPath =
      format === 'zip'
        ? getCertificateZipDownloadUrl(product) || vendorEoiCertificateZipDownloadPath(productId)
        : getCertificateDownloadUrl(product) || vendorEoiCertificateDownloadPath(productId);
  } else {
    downloadPath =
      format === 'zip'
        ? vendorEoiCertificateZipDownloadPath(productId)
        : vendorEoiCertificateDownloadPath(productId);
  }

  const defaultName =
    format === 'zip'
      ? eoiNo && eoiNo !== '—'
        ? `GreenPro_Certificates_${eoiNo}.zip`
        : 'greenpro-certificates.zip'
      : eoiNo && eoiNo !== '—'
        ? `GreenPro_Certificate_${eoiNo}.pdf`
        : 'greenpro-certificate.pdf';

  await downloadAuthenticatedFile(downloadPath, {
    fallbackName: options?.fallbackName || defaultName,
  });
}

export async function downloadVendorUrnCertificatesPdf(urnNo: string): Promise<void> {
  return runWithVendorFormBusy(async () => {
  const safeUrn = String(urnNo ?? '').trim();
  if (!safeUrn) throw new Error('URN is missing for this row.');
  await downloadAuthenticatedFile(vendorUrnCertificatesPdfDownloadPath(safeUrn), {
    fallbackName: `Certificates_${safeUrn}.pdf`,
  });
  });
}

/** Local Next.js PDF preview routes (legacy HTML/PDF preview UI only). */
export function buildCertificatePreviewDownloadUrl(values?: CertificateDownloadTemplateParams): string {
  const params = new URLSearchParams();
  appendTemplateParams(params, values);
  const qs = params.toString();
  return vendorPath(qs ? `/api/certificate-preview/download?${qs}` : '/api/certificate-preview/download');
}

export function buildCertificatePreviewViewUrl(values?: CertificateDownloadTemplateParams): string {
  const params = new URLSearchParams();
  appendTemplateParams(params, values);
  const qs = params.toString();
  return vendorPath(qs ? `/api/certificate-preview/view?${qs}` : '/api/certificate-preview/view');
}

export function buildCertificateHtmlPreviewUrl(values?: CertificateDownloadTemplateParams): string {
  const params = new URLSearchParams();
  const htmlFields: CertificateDownloadTemplateParams = {
    productName: values?.productName,
    eoiNo: values?.eoiNo,
    manufacturerName: values?.manufacturerName,
    validDate: values?.validDate,
  };
  appendTemplateParams(params, htmlFields);
  const qs = params.toString();
  return vendorPath(qs ? `/certificate-preview/html?${qs}` : '/certificate-preview/html');
}

function certificateDownloadFileName(
  eoiNo: string | undefined,
  pageCount: number,
): string {
  const eoi = String(eoiNo ?? '').trim();
  if (!eoi) return 'greenpro-certificate.pdf';
  if (pageCount > 1) return `GreenPro_Certificates_${eoi}.pdf`;
  return `GreenPro_Certificate_${eoi}.pdf`;
}

export async function mergeCertificateTemplatePdfs(
  templateParamsList: CertificateDownloadTemplateParams[],
): Promise<Blob> {
  if (templateParamsList.length === 0) {
    throw new Error('No certificate templates to download');
  }

  const mergedPdf = await PDFDocument.create();
  for (const params of templateParamsList) {
    const certUrl = buildCertificatePreviewViewUrl(params);
    const response = await fetch(certUrl, { credentials: 'include' });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const eoi = String(params.eoiNo ?? '').trim() || 'EOI';
      throw new Error(errText || `Failed to render certificate for ${eoi}`);
    }
    const bytes = await response.arrayBuffer();
    const sourcePdf = await PDFDocument.load(bytes);
    const pages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
    for (const page of pages) mergedPdf.addPage(page);
  }

  const mergedBytes = await mergedPdf.save();
  const mergedBuffer = new Uint8Array(mergedBytes).buffer as ArrayBuffer;
  return new Blob([mergedBuffer], { type: 'application/pdf' });
}

type UrnDetailsPlantsSource = {
  item?: {
    plants?: unknown[];
  } | null;
};

export async function resolveCertificateLocationsForEoi(
  product: EOIProduct,
  eoiNo: string,
  urn: string,
  fetchUrnDetails?: (urn: string) => Promise<UrnDetailsPlantsSource>,
): Promise<string[]> {
  const plants = await resolveCertificatePlantsForEoi(product, eoiNo, urn, fetchUrnDetails);
  const locations = plants.map((plant) => plant.location.trim()).filter(Boolean);
  if (locations.length > 0) return locations;

  const fallback = getCertificateLocationForProduct(product);
  return fallback ? [fallback] : [];
}

function plantRowsFromProduct(product: EOIProduct): Record<string, unknown>[] {
  if (!Array.isArray(product.plants) || product.plants.length === 0) return [];
  return product.plants
    .filter((plant) => plant && typeof plant === 'object')
    .map((plant) => plant as Record<string, unknown>);
}

function plantDisplayName(plant: Record<string, unknown>, index: number): string {
  const name = str(plant.plantName ?? plant.plant_name ?? plant.name);
  return name || `Plant ${index + 1}`;
}

function plantRowId(plant: Record<string, unknown>, index: number): string {
  return (
    str(
      plant.productPlantId ??
        plant.product_plant_id ??
        plant.plantId ??
        plant.plant_id ??
        plant._id ??
        plant.id,
    ) || `plant-${index + 1}`
  );
}

function filterPlantsForEoi(
  plants: unknown[],
  eoiNo: string,
): Record<string, unknown>[] {
  const trimmedEoi = String(eoiNo ?? '').trim();
  return plants
    .filter((plant) => {
      if (!plant || typeof plant !== 'object') return false;
      const row = plant as Record<string, unknown>;
      const rowEoi = String(row.eoiNo ?? row.eoi_no ?? row.eoiNumber ?? '').trim();
      return !trimmedEoi || !rowEoi || rowEoi === trimmedEoi;
    })
    .map((plant) => plant as Record<string, unknown>);
}

function mapPlantRowsToCertificateOptions(
  plantRows: Record<string, unknown>[],
): CertificatePlantOption[] {
  return plantRows.map((plant, index) => ({
    plantId: plantRowId(plant, index),
    plantName: plantDisplayName(plant, index),
    location: formatPlantCertificateLocation(plant),
  }));
}

/** Plant rows for the certificate download picker (name + location per manufacturing unit). */
export async function resolveCertificatePlantsForEoi(
  product: EOIProduct,
  eoiNo: string,
  urn: string,
  fetchUrnDetails?: (urn: string) => Promise<UrnDetailsPlantsSource>,
): Promise<CertificatePlantOption[]> {
  const productId = getCertifiedProductMongoId(product);
  const trimmedUrn = String(urn ?? '').trim();
  const trimmedEoi = String(eoiNo ?? '').trim();
  const expectedUnits = getManufacturingUnitsCount(product);

  let apiPlants: EoiPlantCertificate[] = [];
  if (productId) {
    try {
      apiPlants = await fetchEoiPlantCertificates(
        product,
        getPlantCertificatesListUrl(product) || undefined,
      );
    } catch {
      apiPlants = [];
    }
  }

  let plantRows = plantRowsFromProduct(product);

  if (
    fetchUrnDetails &&
    expectedUnits > plantRows.length &&
    trimmedUrn &&
    trimmedUrn !== '—'
  ) {
    try {
      const details = await fetchUrnDetails(trimmedUrn);
      const fromUrn = filterPlantsForEoi(details?.item?.plants ?? [], trimmedEoi);
      if (fromUrn.length > plantRows.length) {
        plantRows = fromUrn;
      }
    } catch {
      // Keep list-derived plants when URN details cannot be loaded.
    }
  }

  if (plantRows.length > 0) {
    const options = mapPlantRowsToCertificateOptions(plantRows);
    if (apiPlants.length > 0) {
      return options.map((option, index) => {
        const api =
          apiPlants.find((row) => row.plantId === option.plantId) ??
          apiPlants[index];
        if (!api) return option;
        return {
          ...option,
          plantName: api.plantName || option.plantName,
          downloadPath: api.downloadPath,
        };
      });
    }
    return options;
  }

  if (apiPlants.length > 0) {
    return apiPlants.map((plant, index) => ({
      plantId: plant.plantId,
      plantName: plant.plantName || `Plant ${index + 1}`,
      location: '',
      downloadPath: plant.downloadPath,
    }));
  }

  const locations = getCertificateLocationsForProduct(product);
  if (locations.length > 0) {
    return locations.map((location, index) => ({
      plantId: `plant-${index + 1}`,
      plantName: `Plant ${index + 1}`,
      location,
    }));
  }

  const fallback = getCertificateLocationForProduct(product);
  return [
    {
      plantId: 'plant-1',
      plantName: 'Plant 1',
      location: fallback,
    },
  ];
}

export async function downloadCertificateForPlantOption(
  productMongoId: string,
  plant: CertificatePlantOption,
  values?: CertificateDownloadTemplateParams,
): Promise<void> {
  const productId = String(productMongoId ?? '').trim();
  if (!productId) throw new Error('Product id is missing for this certified row.');

  const location = plant.location.trim();
  const eoi = String(values?.eoiNo ?? '').trim();
  const plantSlug = String(plant.plantName ?? plant.plantId ?? 'plant')
    .trim()
    .replace(/[^\w.-]+/g, '_');

  // Always render via the vendor certificate template (background + layout).
  // Backend per-plant URLs return a plain text-only PDF without artwork.
  await downloadVendorEoiCertificate(
    productId,
    {
      ...values,
      location: location || values?.location,
    },
    {
      locations: location ? [location] : undefined,
      fallbackName:
        eoi && eoi !== '—'
          ? `GreenPro_Certificate_${eoi}_${plantSlug}.pdf`
          : `greenpro-certificate-${plantSlug}.pdf`,
    },
  );
}

async function readBlobErrorMessage(data: unknown): Promise<string | null> {
  if (!(data instanceof Blob)) return null;
  try {
    const text = await data.text();
    if (!text.trim()) return null;
    try {
      const parsed = JSON.parse(text) as { message?: unknown };
      if (typeof parsed.message === 'string' && parsed.message.trim()) return parsed.message.trim();
      if (Array.isArray(parsed.message)) return parsed.message.map(String).join(', ');
    } catch {
      return text.trim();
    }
    return text.trim();
  } catch {
    return null;
  }
}

export function formatCertificateDownloadError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data instanceof Blob) {
      return 'Certificate download failed';
    }
    if (typeof data === 'object' && data && 'message' in data) {
      const msg = (data as { message?: unknown }).message;
      if (typeof msg === 'string' && msg.trim()) return msg;
      if (Array.isArray(msg)) return msg.map(String).join(', ');
    }
    return error.message || 'Certificate download failed';
  }
  return error instanceof Error ? error.message : 'Certificate download failed';
}

export async function formatCertificateDownloadErrorAsync(error: unknown): Promise<string> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    const fromBlob = await readBlobErrorMessage(error.response.data);
    if (fromBlob) return fromBlob;
  }
  return formatCertificateDownloadError(error);
}

export { getPlantCertificatesListUrl };
