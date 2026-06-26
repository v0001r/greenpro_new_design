import { getVendorBasePath } from '@/lib/publicPath';

export type CertificatePreviewFields = {
  productName?: string;
  eoiNo?: string;
  manufacturerName?: string;
  validDate?: string;
};

/** Absolute URL for a file under `public/certificate/`. */
export function certificateAssetUrl(relativePath: string): string {
  const rel = relativePath.replace(/^\/+/, '').replace(/^certificate\//, '');
  const base = getVendorBasePath();
  const prefix = base ? `${base}/certificate` : '/certificate';
  const path = `${prefix}/${rel}`.replace(/\/+/g, '/');
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${path}`;
  }
  return path;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildCertificateHtmlShell(fields: CertificatePreviewFields): string {
  const productName = escapeHtml(fields.productName?.trim() || 'N/A');
  const eoiNo = escapeHtml(fields.eoiNo?.trim() || 'N/A');
  const manufacturerName = escapeHtml(fields.manufacturerName?.trim() || 'N/A');
  const validDate = escapeHtml(fields.validDate?.trim() || 'N/A');

  const cssBootstrap = certificateAssetUrl('css/bootstrap.min.css');
  const cssStylesheet = certificateAssetUrl('fonts/stylesheet.css');
  const cssPrint = certificateAssetUrl('fonts/print.css');

  const imgOpacity = certificateAssetUrl('green-pro-logo-opacity.png');
  const imgGreenPro = certificateAssetUrl('green-pro-logo.png');
  const imgCii = certificateAssetUrl('cii-full_o.png');
  const imgJamshyd = certificateAssetUrl('jamshyd.png');
  const imgParasu = certificateAssetUrl('parasu.png');
  const imgSignature3 = certificateAssetUrl('signature3.png');
  const imgIgbc = certificateAssetUrl('igbc.png');
  const imgGreenico = certificateAssetUrl('greenico.png');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link href="${cssBootstrap}" rel="stylesheet" type="text/css" />
    <link href="${cssStylesheet}" rel="stylesheet" type="text/css" />
    <link href="${cssPrint}" rel="stylesheet" type="text/css" media="print" />
    <style>
      html, body { margin: 0; padding: 0; background: #fff; }
      .certificate-wrap { max-width: 900px; margin: 0 auto; }
    </style>
  </head>
  <body>
    <div class="certificate-wrap">
      <section>
        <div class="container-fluid">
          <div style="background: #fff;">
            <div class="row">
              <div class="col-lg-12 col-md-12 certificate-block">
                <img
                  src="${imgOpacity}"
                  alt=""
                  style="position: absolute; background-repeat: no-repeat; background-position: center; background-size: 500px; display: block; margin: 30px auto 0; left: 0; right: 0; opacity: 0.15; max-width: 500px; width: 100%; pointer-events: none;"
                />
                <div class="col-lg-6 certicate-logo-left">
                  <img src="${imgGreenPro}" class="img-responsive" title="Green Pro" alt="Green Pro" width="120" style="margin-top: 10px; margin-left: 20px;" />
                </div>
                <div class="col-lg-6 certicate-logo-right">
                  <img src="${imgCii}" class="img-responsive" title="CII" alt="CII" width="140" style="width: 236.75px; float: right;" />
                </div>
                <div style="height: 105px;"></div>
                <div class="certificate-text">
                  <h3 class="certificate_heaading">CII-Green Products and Services Council</h3>
                  <p>hereby certifies that</p>
                  <h3>${productName}</h3>
                  <h5>${eoiNo}</h5>
                  <p class="text">
                    Manufactured by <span>${manufacturerName}</span> meets the requirements of Greenpro Ecolabel and qualifies as Green Product.<br />
                    This certification is valid till <span>${validDate}</span>
                  </p>
                </div>
                <div class="col-lg-12" style="height: 100px;">
                  <div class="col-lg-3 signature-block" style="float: none">
                    <img src="${imgJamshyd}" alt="Jamshyd N Godrej" />
                    <h3 style="float: none; text-align: center;">Jamshyd N Godrej</h3>
                    <p style="float: none;">Chairman, CII-Godrej GBC</p>
                  </div>
                  <div class="col-lg-6 signature-block" style="float: none">
                    <img src="${imgParasu}" alt="ParasuRaman R" />
                    <h3 style="float: none; text-align: center;">ParasuRaman R</h3>
                    <p style="float: none;">Chairman, CII-Green Products &amp; Services Council</p>
                  </div>
                  <div class="col-lg-3 signature-block" style="float: none">
                    <img src="${imgSignature3}" alt="K S Venkatagiri" />
                    <h3 style="float: none; text-align: center;">K S Venkatagiri</h3>
                    <p style="float: none;">Executive Director, CII-Godrej GBC</p>
                  </div>
                </div>
                <div class="footer-logo">
                  <p style="font-size: 15px;">Supporting Council and Programmes</p>
                  <img src="${imgIgbc}" alt="IGBC" />
                  <img src="${imgGreenico}" alt="Greenico" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </body>
</html>`;
}

export function getFilledCertificateHtml(fields: CertificatePreviewFields): string {
  return buildCertificateHtmlShell(fields);
}

export function certificatePreviewFieldsFromSearchParams(
  params: URLSearchParams | Record<string, string | string[] | undefined>
): CertificatePreviewFields {
  const read = (key: string): string | undefined => {
    if (params instanceof URLSearchParams) {
      const v = params.get(key);
      return v?.trim() || undefined;
    }
    const raw = params[key];
    if (Array.isArray(raw)) return raw[0]?.trim() || undefined;
    return raw?.trim() || undefined;
  };
  return {
    productName: read('productName'),
    eoiNo: read('eoiNo'),
    manufacturerName: read('manufacturerName'),
    validDate: read('validDate'),
  };
}
