"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Home, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import axios from "axios";
import { api } from "@/lib/api";
import { nextAdminRoute } from "@/lib/adminBasePath";
import { Button } from "@/components/ui/Button";
import UnCertifiedProductsHierarchy from "@/components/products/uncertified/UnCertifiedProductsHierarchy";
import type { UncertifiedEoi, UncertifiedManufacturer, UncertifiedUrn } from "@/lib/adminProductsList";
import { urnExpandKey } from "@/lib/adminProductsList";
import { parseRenewAdminListResponse } from "@/lib/renew/parseRenewAdminList";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import AdminProductsEoiViewModal from "@/components/products/AdminProductsEoiViewModal";
import { PortalPagination } from "@/components/portal/portal-pagination";
import { formatValidTillDisplay } from "@/lib/validTillDateInput";

const ITEMS_PER_PAGE = 10;

function text(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v == null) continue;
    const s = String(v).trim();
    if (s) return s;
  }
  return "";
}

export default function RenewProductsHierarchyPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [manufacturers, setManufacturers] = useState<UncertifiedManufacturer[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [expandedManufacturerId, setExpandedManufacturerId] = useState<string | null>(null);
  const [expandedUrnKey, setExpandedUrnKey] = useState<string | null>(null);
  const [eoiSearch, setEoiSearch] = useState<Record<string, string>>({});
  const [eoiPages, setEoiPages] = useState<Record<string, number>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [viewEoi, setViewEoi] = useState<(UncertifiedEoi & { urn: string; manufacturerName?: string }) | null>(null);

  const loadRenewProducts = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const { data } = await api.get("/renew/admin/renew-list");
      setManufacturers(parseRenewAdminListResponse(data));
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to load renew products";
      setListError(msg);
      setManufacturers([]);
      toast.error(msg);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRenewProducts();
  }, [loadRenewProducts]);

  const filteredManufacturers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return manufacturers;
    return manufacturers
      .map((mfr) => {
        const mfrMatch = mfr.name.toLowerCase().includes(q);
        const urns = mfr.urns
          .map((urn) => {
            const urnMatch = urn.urn.toLowerCase().includes(q);
            const eois = mfrMatch || urnMatch
              ? urn.eois
              : urn.eois.filter((e) =>
                  e.eoiNumber.toLowerCase().includes(q) ||
                  e.productName.toLowerCase().includes(q) ||
                  e.category.toLowerCase().includes(q)
                );
            if (eois.length === 0) return null;
            return { ...urn, eois, totalEoi: eois.length };
          })
          .filter((u): u is UncertifiedUrn => u != null);
        if (urns.length === 0) return null;
        return {
          ...mfr,
          urns,
          totalUrns: urns.length,
          totalEois: urns.reduce((sum, u) => sum + u.eois.length, 0),
        };
      })
      .filter((m): m is UncertifiedManufacturer => m != null);
  }, [manufacturers, search]);

  const totalItems = filteredManufacturers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedManufacturers = filteredManufacturers.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handleExport = async () => {
    const rows = filteredManufacturers.flatMap((mfr) =>
      mfr.urns.flatMap((urn) =>
        urn.eois.map((eoi) => ({
          Manufacturer: mfr.name,
          URN: urn.urn,
          EOI: eoi.eoiNumber,
          "Product Name": eoi.productName,
          Category: eoi.category,
          Status: eoi.status,
          "Valid Till": formatValidTillDisplay(eoi.validTill),
        }))
      )
    );
    if (!ensureAdminExportHasData(rows.length)) return;

    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Renew Products");
    XLSX.writeFile(wb, `renew-products-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold text-[#2d5a45] dark:text-emerald-700">Renew Products</h1>
          <span className="hidden h-6 w-px bg-gray-400 lg:inline" />
          <nav className="flex items-center gap-2 text-sm text-gray-500" aria-label="Breadcrumb">
            <Link href="/dashboard" className="hover:text-gray-700 dark:hover:text-gray-300">
              <Home size={16} />
            </Link>
            <span>&gt;</span>
            <span>Products</span>
            <span>&gt;</span>
            <span className="font-medium text-[#3d6b4f] dark:text-emerald-500">Renew Products</span>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 lg:flex-nowrap">
          <div className="relative w-[320px] shrink-0 max-w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search URN, EOI, product, manufacturer"
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950"
            />
          </div>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => void handleExport()}>
            <Download className="h-4 w-4" /> Export
          </Button>
        </div>
      </div>

      <UnCertifiedProductsHierarchy
        manufacturers={paginatedManufacturers}
        listLoading={listLoading}
        listError={listError}
        expandedManufacturerId={expandedManufacturerId}
        expandedUrnKey={expandedUrnKey}
        eoiSearch={eoiSearch}
        eoiPages={eoiPages}
        eoiActions="viewOnly"
        urnNavigateActionLabel="Continue Renewal"
        emptyMessage="No renew products found."
        onToggleManufacturer={(manufacturerId) =>
          setExpandedManufacturerId((prev) => (prev === manufacturerId ? null : manufacturerId))
        }
        onToggleUrn={(manufacturerId, urn) => {
          setExpandedManufacturerId(manufacturerId);
          const key = urnExpandKey(manufacturerId, urn);
          setExpandedUrnKey((prev) => (prev === key ? null : key));
        }}
        onEoiSearchChange={(urnKey, value) => {
          setEoiSearch((prev) => ({ ...prev, [urnKey]: value }));
          setEoiPages((prev) => ({ ...prev, [urnKey]: 1 }));
        }}
        onEoiPageChange={(urnKey, page) => {
          setEoiPages((prev) => ({ ...prev, [urnKey]: page }));
        }}
        onNavigateUrnDetails={(urn) => {
          router.push(
            nextAdminRoute(`/dashboard/products/renew/urn/${encodeURIComponent(urn)}/quick-view`)
          );
        }}
        onViewEoi={(eoi, urn, manufacturerName) => setViewEoi({ ...eoi, urn, manufacturerName })}
      />

      <div className="flex flex-col gap-3 pt-1.5 sm:flex-row sm:items-center sm:justify-between text-[14px]">
        <p className="text-gray-500 dark:text-gray-400">
          Showing {totalItems === 0 ? 0 : startIndex + 1} to {Math.min(startIndex + paginatedManufacturers.length, totalItems)} of {totalItems} entries
        </p>
        <PortalPagination
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>

      <AdminProductsEoiViewModal eoi={viewEoi} onClose={() => setViewEoi(null)} />
    </div>
  );
}

