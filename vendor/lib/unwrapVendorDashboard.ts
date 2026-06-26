import type { DashboardData } from "@/services/vendor.service";
import { parseProgressTracking } from "@/lib/vendorDashboardProgress";

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function block(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

/** Unwraps GET /vendor/dashboard body (`data` wrapper or flat). */
export function unwrapVendorDashboardPayload(raw: unknown): DashboardData | null {
  const root = block(raw);
  const inner = block(root.data);
  const payload = Object.keys(inner).length ? inner : root;

  if (!Object.keys(payload).length) return null;

  const products = block(payload.products);
  const certified = block(payload.certifiedProducts ?? payload.certified_products);
  const payment = block(payload.paymentPendingAmount ?? payload.payment_pending_amount);
  const partners = block(payload.partners);
  const events = block(payload.upcomingEventsCount ?? payload.upcoming_events_count);
  const latestUrnRaw = payload.latestUrn ?? payload.latest_urn;
  const latestEoiRaw = payload.latestEoi ?? payload.latest_eoi;

  const latestUrn = Array.isArray(latestUrnRaw) ? latestUrnRaw : [];
  const latestEoi = Array.isArray(latestEoiRaw) ? latestEoiRaw : [];

  const progressRaw = payload.progressTracking ?? payload.progress_tracking;
  const progressTracking = progressRaw != null ? parseProgressTracking(progressRaw) : null;

  const paymentAmount = payment.payment_pending_amount ?? payment.paymentPendingAmount;
  const paymentPending =
    paymentAmount === undefined || paymentAmount === null
      ? null
      : num(paymentAmount);

  return {
    products: { product_count: num(products.product_count) },
    certifiedProducts: {
      certified_product_count: num(
        certified.certified_product_count ?? certified.certifiedProductCount
      ),
    },
    paymentPendingAmount: {
      payment_pending_amount: paymentPending,
    },
    partners: { partner_count: num(partners.partner_count) },
    upcomingEventsCount: {
      upcoming_events_count: num(
        events.upcoming_events_count ?? events.upcomingEventsCount
      ),
    },
    latestUrn: latestUrn.map((row) => {
      const r = block(row);
      return {
        urn_no: String(r.urn_no ?? r.urnNo ?? ""),
        urn_status: num(r.urn_status ?? r.urnStatus),
        product_status: num(r.product_status ?? r.productStatus),
      };
    }),
    latestEoi: latestEoi.map((row) => {
      const r = block(row);
      return {
        eoi_no: String(r.eoi_no ?? r.eoiNo ?? ""),
        product_name: String(r.product_name ?? r.productName ?? ""),
        product_status: num(r.product_status ?? r.productStatus),
      };
    }),
    progressTracking,
  };
}
