import { api } from "@/lib/api";
import {
  parseAdminProductsListResponse,
  type AdminProductsListResponse,
  type UncertifiedEoi,
  type UncertifiedManufacturer,
} from "@/lib/adminProductsList";
import { fetchAdminPaymentsList, paymentForTypeLabel } from "@/lib/paymentApi";
import type { PaymentRow, PaymentStatus } from "@/components/payment/PaymentHistoryTable";
import { formatInrCurrency } from "@/lib/formatInrCurrency";

export type DashboardRecentPayment = {
  id: string;
  manufacturer: string;
  amount: string;
  date: string;
  status: string;
  txnId: string;
  type: string;
  method: string;
};

export type DashboardRecentApplication = {
  id: string;
  eoiNumber: string;
  product: string;
  manufacturer: string;
  category: string;
  status: string;
  date: string;
};

function paymentStatusLabel(status: PaymentStatus): string {
  if (status === "approved") return "Paid";
  if (status === "pending") return "Pending";
  if (status === "rejected") return "Rejected";
  if (status === "generated") return "Submitted";
  return status;
}

function flattenRecentEois(manufacturers: UncertifiedManufacturer[], limit: number): UncertifiedEoi[] {
  const rows: Array<UncertifiedEoi & { manufacturerName: string }> = [];
  for (const m of manufacturers) {
    for (const urn of m.urns) {
      for (const eoi of urn.eois) {
        rows.push({ ...eoi, manufacturerName: m.name });
      }
    }
  }
  rows.sort((a, b) => {
    const ta = Date.parse(a.date) || 0;
    const tb = Date.parse(b.date) || 0;
    return tb - ta;
  });
  return rows.slice(0, limit);
}

export function mapRecentPayment(row: PaymentRow): DashboardRecentPayment {
  return {
    id: row.id,
    manufacturer: row.vendor || "—",
    amount: formatInrCurrency(row.amount),
    date: row.createdOn || "—",
    status: paymentStatusLabel(row.status),
    txnId: row.paymentReferenceNo || row.urnNumber || "—",
    type: paymentForTypeLabel(row.forType),
    method: row.mode || "—",
  };
}

export function mapRecentApplication(
  eoi: UncertifiedEoi & { manufacturerName?: string }
): DashboardRecentApplication {
  return {
    id: eoi.id,
    eoiNumber: eoi.eoiNumber || "—",
    product: eoi.productName || "—",
    manufacturer: eoi.manufacturerName || eoi.clientName || "—",
    category: eoi.category || "—",
    status: eoi.status || "Pending",
    date: eoi.date || "—",
  };
}

export async function fetchDashboardRecentPayments(limit = 6): Promise<DashboardRecentPayment[]> {
  const result = await fetchAdminPaymentsList({
    page: 1,
    limit,
    sort: "createdAt:desc",
  });
  return result.rows.map(mapRecentPayment);
}

export async function fetchDashboardRecentApplications(
  limit = 6
): Promise<DashboardRecentApplication[]> {
  const { data } = await api.post<unknown>("/api/admin/products/list", {
    page: 1,
    limit: 30,
    status: [0, 1, 2, 3, 4],
  });
  const parsed = parseAdminProductsListResponse((data ?? { data: [] }) as AdminProductsListResponse);
  const flat = flattenRecentEois(parsed.manufacturers, limit);
  return flat.map((e) => mapRecentApplication(e));
}
