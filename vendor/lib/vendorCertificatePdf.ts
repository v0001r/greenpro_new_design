import fs from 'fs';
import path from 'path';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

/** Page size from legacy @page rule — do not change. */
export const CERTIFICATE_PAGE_W = 787;
export const CERTIFICATE_PAGE_H = 590;

const PRODUCT_SZ = 18;
const EOI_SZ = 15;
const P_SZ = 12;

const Y_PRODUCT = 341.4;
const Y_EOI = 311.8;
const Y_MANU1 = 283.6;
const Y_MANU2 = 261.7;
const Y_VALID = 239.7;

const BACKGROUND_FILE = 'GPAMNS281001 2_page-0001.jpg';

export type CertificatePdfFields = {
  productName?: string;
  eoiNo?: string;
  manufacturerName?: string;
  location?: string;
  validDate?: string;
};

function escapeText(v: string): string {
  return String(v ?? '').replace(/[^\x00-\xFF]/g, '?');
}

type Font = Awaited<ReturnType<PDFDocument['embedStandardFont']>>;
type Page = ReturnType<PDFDocument['addPage']>;

function centreInBox(
  page: Page,
  text: string,
  font: Font,
  size: number,
  boxLeft: number,
  boxWidth: number,
  y: number,
  color = rgb(0, 0, 0)
) {
  const w = font.widthOfTextAtSize(text, size);
  const x = boxLeft + Math.max(0, (boxWidth - w) / 2);
  page.drawText(text, { x, y, size, font, color });
}

function centreSegments(
  page: Page,
  segs: Array<{ text: string; font: Font; size: number; color?: ReturnType<typeof rgb> }>,
  boxLeft: number,
  boxWidth: number,
  y: number
) {
  const totalW = segs.reduce((sum, s) => sum + s.font.widthOfTextAtSize(s.text, s.size), 0);
  let x = boxLeft + Math.max(0, (boxWidth - totalW) / 2);
  for (const s of segs) {
    page.drawText(s.text, { x, y, size: s.size, font: s.font, color: s.color ?? rgb(0, 0, 0) });
    x += s.font.widthOfTextAtSize(s.text, s.size);
  }
}

async function embedImage(pdfDoc: PDFDocument, filePath: string) {
  const bytes = fs.readFileSync(filePath);
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  if (isJpeg) return pdfDoc.embedJpg(bytes);
  try {
    return await pdfDoc.embedPng(bytes);
  } catch {
    return pdfDoc.embedJpg(bytes);
  }
}

function certificateBackgroundPath(): string {
  const relative = path.join('public', 'certificate', BACKGROUND_FILE);
  const candidates = [
    path.join(process.cwd(), relative),
    path.join(process.cwd(), 'vendor', relative),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

export function parseCertificatePdfSearchParams(
  searchParams: URLSearchParams
): CertificatePdfFields {
  return {
    productName: searchParams.get('productName') ?? undefined,
    eoiNo: searchParams.get('eoiNo') ?? undefined,
    manufacturerName: searchParams.get('manufacturerName') ?? undefined,
    location: searchParams.get('location') ?? undefined,
    validDate: searchParams.get('validDate') ?? undefined,
  };
}

export async function buildCertificatePdfBytes(fields: CertificatePdfFields): Promise<Uint8Array> {
  const productName = escapeText(fields.productName ?? 'N/A');
  const eoiNo = escapeText(fields.eoiNo ?? 'N/A');
  const manufacturerName = escapeText(fields.manufacturerName ?? 'N/A');
  const location = escapeText(fields.location ?? '');
  const validDate = escapeText(fields.validDate ?? 'N/A');

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([CERTIFICATE_PAGE_W, CERTIFICATE_PAGE_H]);

  try {
    const bgPath = certificateBackgroundPath();
    const bg = await embedImage(pdfDoc, bgPath);
    page.drawImage(bg, { x: 0, y: 0, width: CERTIFICATE_PAGE_W, height: CERTIFICATE_PAGE_H });
  } catch (err) {
    console.error('[vendorCertificatePdf] background embed failed:', err);
  }

  const boldFont = await pdfDoc.embedStandardFont(StandardFonts.HelveticaBold);
  const regularFont = await pdfDoc.embedStandardFont(StandardFonts.Helvetica);
  const italicFont = await pdfDoc.embedStandardFont(StandardFonts.HelveticaOblique);
  const boldItalicFont = await pdfDoc.embedStandardFont(StandardFonts.HelveticaBoldOblique);

  const fullW = CERTIFICATE_PAGE_W;

  centreInBox(page, productName, boldFont, PRODUCT_SZ, 0, fullW, Y_PRODUCT);
  centreInBox(page, `(${eoiNo})`, regularFont, EOI_SZ, 0, fullW, Y_EOI);

  const hasLoc = location.trim().length > 0;
  centreSegments(
    page,
    [
      { text: 'Manufactured by ', font: italicFont, size: P_SZ },
      { text: manufacturerName, font: boldItalicFont, size: P_SZ },
      ...(hasLoc
        ? [
            { text: ' at ', font: italicFont, size: P_SZ },
            { text: location, font: boldItalicFont, size: P_SZ },
          ]
        : []),
      { text: ' meets the requirements of', font: italicFont, size: P_SZ },
    ],
    0,
    fullW,
    Y_MANU1
  );

  centreSegments(
    page,
    [{ text: 'GreenPro Ecolabel and qualifies as Green Product.', font: italicFont, size: P_SZ }],
    0,
    fullW,
    Y_MANU2
  );

  centreSegments(
    page,
    [
      { text: 'This certification is valid till ', font: italicFont, size: P_SZ },
      { text: validDate, font: boldItalicFont, size: P_SZ },
    ],
    0,
    fullW,
    Y_VALID
  );

  return pdfDoc.save();
}

export function certificatePdfFileName(fields: CertificatePdfFields): string {
  const eoi = String(fields.eoiNo ?? '').trim().replace(/[^\w.-]+/g, '_');
  if (eoi) return `GreenPro_Certificate_${eoi}.pdf`;
  return 'greenpro-certificate.pdf';
}
