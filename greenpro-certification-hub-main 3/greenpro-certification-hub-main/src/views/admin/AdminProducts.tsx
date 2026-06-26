"use client";

import { useState, useMemo, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/hooks/use-toast";
import {
  UncertifiedProductsAccordion,
  type UncertifiedManufacturer,
} from "@/components/admin/uncertified-products-accordion";
import { parseProductTab, type ProductViewTab } from "@/lib/admin-product-routes";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  type PortalFilterFieldConfig,
  PRODUCT_CERT_STATUS_OPTIONS,
  URN_STATUS_OPTIONS,
  EOI_STATUS_OPTIONS,
  buildCategoryOptions,
  buildManufacturerOptions,
  REQUEST_TYPE_OPTIONS,
  PRODUCT_REQUEST_STATUS_OPTIONS,
  TEST_RENEWAL_STATUS_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalTableFooter,
  PortalRowActions,
  PortalActionCell,
} from "@/components/portal";
import { useListFilters } from "@/hooks/use-list-filters";
import {
  SEED_CERTIFIED_PRODUCTS,
  SEED_PRODUCT_REQUESTS,
  SEED_REJECTED_PRODUCTS,
  SEED_TEST_RENEWAL_PRODUCTS,
  SEED_UNCERTIFIED_MANUFACTURERS,
  SEED_UNVERIFIED_PRODUCTS,
  SEED_VERIFIED_PRODUCTS,
  type CertifiedProduct,
} from "@/lib/domain-data";

const mockUncertified: UncertifiedManufacturer[] = SEED_UNCERTIFIED_MANUFACTURERS;
const certifiedProducts: CertifiedProduct[] = SEED_CERTIFIED_PRODUCTS;
const verifiedProducts = SEED_VERIFIED_PRODUCTS;
const unverifiedProducts = SEED_UNVERIFIED_PRODUCTS;
const rejectedProducts = SEED_REJECTED_PRODUCTS;
const testRenewalProducts = SEED_TEST_RENEWAL_PRODUCTS;
const productRequests = SEED_PRODUCT_REQUESTS;

const statusVariant: Record<string, "success" | "warning" | "destructive" | "default"> = {
  Certified: "success",
  Verified: "success",
  "Expiring Soon": "warning",
  Expired: "destructive",
  Rejected: "destructive",
  Unverified: "warning",
  Pending: "warning",
  "Under review": "warning",
  "Due for renewal": "warning",
  "Renewal in progress": "success",
};

const ITEMS_PER_PAGE = 10;

const VIEW_TITLES: Record<ProductViewTab, string> = {
  verified: "Verified",
  unverified: "Unverified",
  certified: "Certified Products",
  uncertified: "Un-certified Products",
  expired: "Expired Products",
  rejected: "Rejected Products",
  "test-renewal": "Test Renewal (Temp)",
  request: "Request",
};

const TOOLBAR_META: Record<
  ProductViewTab,
  { subtitle: string; searchPlaceholder: string; addLabel?: string }
> = {
  verified: {
    subtitle: "Products that have passed verification",
    searchPlaceholder: "Search verified products...",
    addLabel: "Add Product",
  },
  unverified: {
    subtitle: "Products awaiting verification review",
    searchPlaceholder: "Search unverified products...",
    addLabel: "Add Product",
  },
  certified: {
    subtitle: "Manage certified, renewed, and expiring products",
    searchPlaceholder: "Search certified products...",
    addLabel: "Add Product",
  },
  uncertified: {
    subtitle: "Expand manufacturers to browse URNs and product EOIs",
    searchPlaceholder: "Search un-certified products...",
    addLabel: "Add New",
  },
  expired: {
    subtitle: "Products past certificate validity",
    searchPlaceholder: "Search expired products...",
  },
  rejected: {
    subtitle: "Rejected certification applications",
    searchPlaceholder: "Search rejected products...",
  },
  "test-renewal": {
    subtitle: "Temporary renewal test queue",
    searchPlaceholder: "Search renewal test items...",
  },
  request: {
    subtitle: "Product and certification requests",
    searchPlaceholder: "Search requests...",
    addLabel: "New Request",
  },
};

function filterBySearch<T extends Record<string, string | number>>(
  rows: T[],
  search: string,
  keys: (keyof T)[]
) {
  const q = search.toLowerCase().trim();
  if (!q) return rows;
  return rows.filter((row) =>
    keys.some((k) => String(row[k]).toLowerCase().includes(q))
  );
}

function applyRowFilters<T extends { category?: string; status?: string; manufacturer?: string; type?: string }>(
  rows: T[],
  filters: { category: string; status: string; manufacturer: string; type: string }
) {
  return rows.filter((row) => {
    if (filters.category !== "all" && row.category !== filters.category) return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.manufacturer !== "all" && row.manufacturer !== filters.manufacturer) return false;
    if (filters.type !== "all" && row.type !== filters.type) return false;
    return true;
  });
}

function filterUncertifiedData(
  manufacturers: UncertifiedManufacturer[],
  filters: { category: string; urnStatus: string; eoiStatus: string }
) {
  return manufacturers
    .map((mfr) => {
      const urns = mfr.urns
        .filter((urn) => filters.urnStatus === "all" || urn.status === filters.urnStatus)
        .map((urn) => ({
          ...urn,
          eois: urn.eois.filter(
            (e) =>
              (filters.category === "all" || e.category === filters.category) &&
              (filters.eoiStatus === "all" || e.status === filters.eoiStatus)
          ),
        }))
        .filter((urn) => urn.eois.length > 0);
      return urns.length > 0 ? { ...mfr, urns } : null;
    })
    .filter(Boolean) as UncertifiedManufacturer[];
}

function searchUncertified(
  manufacturers: UncertifiedManufacturer[],
  search: string
): UncertifiedManufacturer[] {
  const q = search.toLowerCase().trim();
  if (!q) return manufacturers;

  return manufacturers
    .map((mfr) => {
      if (mfr.name.toLowerCase().includes(q)) return mfr;

      const urns = mfr.urns
        .map((urn) => {
          if (urn.urn.toLowerCase().includes(q)) return urn;
          const eois = urn.eois.filter(
            (e) =>
              e.eoiNumber.toLowerCase().includes(q) ||
              e.clientName.toLowerCase().includes(q) ||
              e.product.toLowerCase().includes(q) ||
              e.category.toLowerCase().includes(q)
          );
          if (eois.length > 0) return { ...urn, eois };
          return null;
        })
        .filter(Boolean) as typeof mfr.urns;

      if (urns.length > 0) return { ...mfr, urns };
      return null;
    })
    .filter(Boolean) as UncertifiedManufacturer[];
}

const uncertifiedCategories = [
  ...new Set(
    mockUncertified.flatMap((m) => m.urns.flatMap((u) => u.eois.map((e) => e.category)))
  ),
];

const productCategories = [
  ...new Set([
    ...certifiedProducts.map((p) => p.category),
    ...verifiedProducts.map((p) => p.category),
    ...unverifiedProducts.map((p) => p.category),
    ...rejectedProducts.map((p) => p.category),
    ...uncertifiedCategories,
  ]),
];

const productManufacturers = [
  ...new Set([
    ...certifiedProducts.map((p) => p.manufacturer),
    ...verifiedProducts.map((p) => p.manufacturer),
    ...unverifiedProducts.map((p) => p.manufacturer),
    ...rejectedProducts.map((p) => p.manufacturer),
    ...testRenewalProducts.map((p) => p.manufacturer),
    ...productRequests.map((p) => p.manufacturer),
  ]),
];

const PRODUCT_FILTER_DEFAULTS = {
  status: "all",
  category: "all",
  manufacturer: "all",
  urnStatus: "all",
  eoiStatus: "all",
  type: "all",
} as const;

export default function AdminProducts() {
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const tab = parseProductTab(searchParams);

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const { filters, setFilter, clearFilters, activeFilterCount } =
    useListFilters(PRODUCT_FILTER_DEFAULTS);

  useEffect(() => {
    setSearch("");
    setCurrentPage(1);
    clearFilters();
  }, [tab, clearFilters]);

  const filteredUncertified = useMemo(() => {
    const structured = filterUncertifiedData(mockUncertified, {
      category: filters.category,
      urnStatus: filters.urnStatus,
      eoiStatus: filters.eoiStatus,
    });
    return searchUncertified(structured, search);
  }, [search, filters.category, filters.urnStatus, filters.eoiStatus]);

  const filteredCertified = useMemo(
    () =>
      filterBySearch(
        applyRowFilters(
          certifiedProducts.filter(
            (p) => p.status === "Certified" || p.status === "Expiring Soon"
          ),
          filters
        ),
        search,
        ["product", "manufacturer", "eoi", "urn", "category"]
      ),
    [search, filters.status, filters.category, filters.manufacturer]
  );

  const filteredExpired = useMemo(
    () =>
      filterBySearch(
        applyRowFilters(
          certifiedProducts.filter((p) => p.status === "Expired"),
          filters
        ),
        search,
        ["product", "manufacturer", "eoi", "urn"]
      ),
    [search, filters.category, filters.manufacturer]
  );

  const filteredVerified = useMemo(
    () =>
      filterBySearch(
        applyRowFilters(verifiedProducts, filters),
        search,
        ["product", "manufacturer", "eoi", "category"]
      ),
    [search, filters.category, filters.manufacturer]
  );

  const filteredUnverified = useMemo(
    () =>
      filterBySearch(
        applyRowFilters(unverifiedProducts, filters),
        search,
        ["product", "manufacturer", "eoi", "category"]
      ),
    [search, filters.category, filters.manufacturer]
  );

  const filteredRejected = useMemo(
    () =>
      filterBySearch(
        applyRowFilters(rejectedProducts, filters),
        search,
        ["product", "manufacturer", "eoi", "reason"]
      ),
    [search, filters.category, filters.manufacturer]
  );

  const filteredTestRenewal = useMemo(
    () =>
      filterBySearch(
        applyRowFilters(testRenewalProducts, filters),
        search,
        ["product", "manufacturer", "eoi", "urn"]
      ),
    [search, filters.status, filters.manufacturer]
  );

  const filteredRequests = useMemo(
    () =>
      filterBySearch(
        applyRowFilters(productRequests, filters),
        search,
        ["product", "manufacturer", "requestId", "type"]
      ),
    [search, filters.status, filters.type, filters.manufacturer]
  );

  const productFilterFields = useMemo((): PortalFilterFieldConfig[] => {
    const categoryField = {
      id: "category",
      label: "Category",
      value: filters.category,
      onChange: (v: string) => {
        setFilter("category", v);
        setCurrentPage(1);
      },
      options: buildCategoryOptions(productCategories),
    };
    const manufacturerField = {
      id: "manufacturer",
      label: "Manufacturer",
      value: filters.manufacturer,
      onChange: (v: string) => {
        setFilter("manufacturer", v);
        setCurrentPage(1);
      },
      options: buildManufacturerOptions(productManufacturers),
    };

    switch (tab) {
      case "uncertified":
        return [
          categoryField,
          {
            id: "urnStatus",
            label: "URN status",
            value: filters.urnStatus,
            onChange: (v) => {
              setFilter("urnStatus", v);
              setCurrentPage(1);
            },
            options: URN_STATUS_OPTIONS,
          },
          {
            id: "eoiStatus",
            label: "EOI status",
            value: filters.eoiStatus,
            onChange: (v) => {
              setFilter("eoiStatus", v);
              setCurrentPage(1);
            },
            options: EOI_STATUS_OPTIONS.filter(
              (o) =>
                o.value === "all" ||
                o.value === "Pending" ||
                o.value === "Submitted"
            ),
          },
        ];
      case "certified":
        return [
          {
            id: "status",
            label: "Certificate status",
            value: filters.status,
            onChange: (v) => setFilter("status", v),
            options: PRODUCT_CERT_STATUS_OPTIONS.filter(
              (o) => o.value !== "Expired"
            ),
          },
          categoryField,
          manufacturerField,
        ];
      case "expired":
        return [categoryField, manufacturerField];
      case "verified":
      case "unverified":
      case "rejected":
        return [categoryField, manufacturerField];
      case "test-renewal":
        return [
          {
            id: "status",
            label: "Renewal status",
            value: filters.status,
            onChange: (v) => setFilter("status", v),
            options: TEST_RENEWAL_STATUS_OPTIONS,
          },
          manufacturerField,
        ];
      case "request":
        return [
          {
            id: "status",
            label: "Request status",
            value: filters.status,
            onChange: (v) => setFilter("status", v),
            options: PRODUCT_REQUEST_STATUS_OPTIONS,
          },
          {
            id: "type",
            label: "Request type",
            value: filters.type,
            onChange: (v) => setFilter("type", v),
            options: REQUEST_TYPE_OPTIONS,
          },
          manufacturerField,
        ];
      default:
        return [];
    }
  }, [tab, filters, setFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUncertified.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUncertified = filteredUncertified.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const navigateToDetails = (urn: string) => {
    router.push(`/admin/urns/${urn.replace("URN-", "")}`);
  };

  const meta = TOOLBAR_META[tab];

  const renderCertifiedTable = (rows: CertifiedRow[], emptyLabel: string) => (
    <>
      <PortalTableWrap minWidth="1100px">
        <PortalTableHead>
          {[
            "#",
            "EOI",
            "URN",
            "Manufacturer",
            "Product",
            "GPSC",
            "Category",
            "Valid Till",
            "Status",
            "Actions",
          ].map((h) => (
            <PortalTableTh
              key={h}
              align={h === "Actions" || h === "Status" ? "center" : "left"}
              className="whitespace-nowrap"
            >
              {h}
            </PortalTableTh>
          ))}
        </PortalTableHead>
        <tbody>
          {rows.map((p, i) => (
            <PortalTableRow key={p.id}>
              <PortalTableIndexCell index={i} />
              <td className="font-mono text-[14px] font-medium text-[#1C1C1E]">{p.eoi}</td>
              <td className="font-mono text-[14px] text-[#8E8E93]">{p.urn}</td>
              <td className="font-semibold text-[#1C1C1E]">{p.manufacturer}</td>
              <td className="font-semibold text-[#1C1C1E]">{p.product}</td>
              <td className="font-mono text-[14px] text-[#1C1C1E]">{p.gpsc}</td>
              <td className="text-[14px] text-[#8E8E93]">{p.category}</td>
              <td className="text-[14px] text-[#8E8E93]">{p.validTill}</td>
              <td className="text-center">
                <StatusBadge variant={statusVariant[p.status] ?? "default"}>
                  {p.status}
                </StatusBadge>
              </td>
              <PortalActionCell>
                <PortalRowActions showDelete={false} />
              </PortalActionCell>
            </PortalTableRow>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={10} className="px-4 py-16 text-center text-[14px] text-[#8E8E93]">
                {emptyLabel}
              </td>
            </tr>
          )}
        </tbody>
      </PortalTableWrap>
      <PortalTableFooter summary={`Showing ${rows.length} entries`} />
    </>
  );

  const renderSimpleProductTable = (
    rows: { id: number; eoi: string; product: string; manufacturer: string; category: string; date: string; status: string }[],
    emptyLabel: string
  ) => (
    <>
      <PortalTableWrap minWidth="900px">
        <PortalTableHead>
          {["#", "EOI", "Product", "Manufacturer", "Category", "Date", "Status", "Actions"].map(
            (h) => (
              <PortalTableTh
                key={h}
                align={h === "Actions" || h === "Status" ? "center" : "left"}
              >
                {h}
              </PortalTableTh>
            )
          )}
        </PortalTableHead>
        <tbody>
          {rows.map((p, i) => (
            <PortalTableRow key={p.id}>
              <PortalTableIndexCell index={i} />
              <td className="font-mono text-[14px] font-medium text-[#1C1C1E]">{p.eoi}</td>
              <td className="font-semibold text-[#1C1C1E]">{p.product}</td>
              <td className="text-[#1C1C1E]">{p.manufacturer}</td>
              <td className="text-[14px] text-[#8E8E93]">{p.category}</td>
              <td className="text-[14px] text-[#8E8E93] whitespace-nowrap">{p.date}</td>
              <td className="text-center">
                <StatusBadge variant={statusVariant[p.status] ?? "default"}>{p.status}</StatusBadge>
              </td>
              <PortalActionCell>
                <PortalRowActions showDelete={false} />
              </PortalActionCell>
            </PortalTableRow>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-16 text-center text-[14px] text-[#8E8E93]">
                {emptyLabel}
              </td>
            </tr>
          )}
        </tbody>
      </PortalTableWrap>
      <PortalTableFooter summary={`Showing ${rows.length} entries`} />
    </>
  );

  const renderContent = () => {
    switch (tab) {
      case "verified":
        return renderSimpleProductTable(filteredVerified, "No verified products found");
      case "unverified":
        return renderSimpleProductTable(filteredUnverified, "No unverified products found");
      case "certified":
        return renderCertifiedTable(filteredCertified, "No certified products found");
      case "uncertified":
        return (
          <>
            <UncertifiedProductsAccordion
              manufacturers={paginatedUncertified}
              onViewUrn={navigateToDetails}
              onViewEoi={(urn) => navigateToDetails(urn)}
              onEditEoi={(urn, eoiId) =>
                toast({ title: "Edit product", description: `EOI ${eoiId} under ${urn}` })
              }
              onDeleteEoi={(urn, eoiId) =>
                toast({ title: "Delete product", description: `EOI ${eoiId} under ${urn}` })
              }
            />
            <PortalTableFooter
              summary={`Showing ${filteredUncertified.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1}-${Math.min(safePage * ITEMS_PER_PAGE, filteredUncertified.length)} of ${filteredUncertified.length} entries`}
              page={safePage}
            />
          </>
        );
      case "expired":
        return renderCertifiedTable(filteredExpired, "No expired products found");
      case "rejected":
        return (
          <>
            <PortalTableWrap minWidth="960px">
              <PortalTableHead>
                {["#", "EOI", "Product", "Manufacturer", "Category", "Date", "Reason", "Status", "Actions"].map(
                  (h) => (
                    <PortalTableTh
                      key={h}
                      align={h === "Actions" || h === "Status" ? "center" : "left"}
                    >
                      {h}
                    </PortalTableTh>
                  )
                )}
              </PortalTableHead>
              <tbody>
                {filteredRejected.map((p, i) => (
                  <PortalTableRow key={p.id}>
                    <PortalTableIndexCell index={i} />
                    <td className="font-mono text-[14px] font-medium text-[#1C1C1E]">{p.eoi}</td>
                    <td className="font-semibold text-[#1C1C1E]">{p.product}</td>
                    <td className="text-[#1C1C1E]">{p.manufacturer}</td>
                    <td className="text-[14px] text-[#8E8E93]">{p.category}</td>
                    <td className="text-[14px] text-[#8E8E93] whitespace-nowrap">{p.date}</td>
                    <td className="text-[14px] text-[#8E8E93] max-w-xs">{p.reason}</td>
                    <td className="text-center">
                      <StatusBadge variant="destructive">{p.status}</StatusBadge>
                    </td>
                    <PortalActionCell>
                      <PortalRowActions showDelete={false} />
                    </PortalActionCell>
                  </PortalTableRow>
                ))}
                {filteredRejected.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-16 text-center text-[14px] text-[#8E8E93]">
                      No rejected products found
                    </td>
                  </tr>
                )}
              </tbody>
            </PortalTableWrap>
            <PortalTableFooter summary={`Showing ${filteredRejected.length} entries`} />
          </>
        );
      case "test-renewal":
        return (
          <>
            <PortalTableWrap minWidth="1000px">
              <PortalTableHead>
                {["#", "EOI", "URN", "Product", "Manufacturer", "Expiry", "Status", "Actions"].map(
                  (h) => (
                    <PortalTableTh
                      key={h}
                      align={h === "Actions" || h === "Status" ? "center" : "left"}
                    >
                      {h}
                    </PortalTableTh>
                  )
                )}
              </PortalTableHead>
              <tbody>
                {filteredTestRenewal.map((p, i) => (
                  <PortalTableRow key={p.id}>
                    <PortalTableIndexCell index={i} />
                    <td className="font-mono text-[14px] font-medium text-[#1C1C1E]">{p.eoi}</td>
                    <td className="font-mono text-[14px] text-[#8E8E93]">{p.urn}</td>
                    <td className="font-semibold text-[#1C1C1E]">{p.product}</td>
                    <td className="text-[#1C1C1E]">{p.manufacturer}</td>
                    <td className="text-[14px] text-[#8E8E93]">{p.expiry}</td>
                    <td className="text-center">
                      <StatusBadge variant={statusVariant[p.status] ?? "default"}>
                        {p.status}
                      </StatusBadge>
                    </td>
                    <PortalActionCell>
                      <PortalRowActions showDelete={false} />
                    </PortalActionCell>
                  </PortalTableRow>
                ))}
                {filteredTestRenewal.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center text-[14px] text-[#8E8E93]">
                      No renewal test items found
                    </td>
                  </tr>
                )}
              </tbody>
            </PortalTableWrap>
            <PortalTableFooter summary={`Showing ${filteredTestRenewal.length} entries`} />
          </>
        );
      case "request":
        return (
          <>
            <PortalTableWrap minWidth="960px">
              <PortalTableHead>
                {["#", "Request ID", "Product", "Manufacturer", "Type", "Date", "Status", "Actions"].map(
                  (h) => (
                    <PortalTableTh
                      key={h}
                      align={h === "Actions" || h === "Status" ? "center" : "left"}
                    >
                      {h}
                    </PortalTableTh>
                  )
                )}
              </PortalTableHead>
              <tbody>
                {filteredRequests.map((p, i) => (
                  <PortalTableRow key={p.id}>
                    <PortalTableIndexCell index={i} />
                    <td className="font-mono text-[14px] font-medium text-[#1C1C1E]">
                      {p.requestId}
                    </td>
                    <td className="font-semibold text-[#1C1C1E]">{p.product}</td>
                    <td className="text-[#1C1C1E]">{p.manufacturer}</td>
                    <td className="text-[14px] text-[#8E8E93]">{p.type}</td>
                    <td className="text-[14px] text-[#8E8E93] whitespace-nowrap">{p.date}</td>
                    <td className="text-center">
                      <StatusBadge variant={statusVariant[p.status] ?? "default"}>
                        {p.status}
                      </StatusBadge>
                    </td>
                    <PortalActionCell>
                      <PortalRowActions showDelete={false} />
                    </PortalActionCell>
                  </PortalTableRow>
                ))}
                {filteredRequests.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center text-[14px] text-[#8E8E93]">
                      No requests found
                    </td>
                  </tr>
                )}
              </tbody>
            </PortalTableWrap>
            <PortalTableFooter summary={`Showing ${filteredRequests.length} entries`} />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title={VIEW_TITLES[tab]}
          subtitle={meta.subtitle}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setCurrentPage(1);
          }}
          searchPlaceholder={meta.searchPlaceholder}
          activeFilterCount={activeFilterCount}
          onClearFilters={() => {
            clearFilters();
            setCurrentPage(1);
          }}
          filterFields={productFilterFields.length > 0 ? productFilterFields : undefined}
          exportLabel="Export"
          addLabel={meta.addLabel}
          onAdd={
            meta.addLabel
              ? () => toast({ title: meta.addLabel, description: `View: ${tab}` })
              : undefined
          }
          betweenExportAndAdd={
            tab === "certified" ? (
              <Button
                variant="outline"
                className="h-9 rounded-xl border-black/[0.06] bg-white px-4 text-[14px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
              >
                Bulk Edit Category
              </Button>
            ) : tab === "test-renewal" ? (
              <Button
                variant="outline"
                className="h-9 gap-2 rounded-xl border-black/[0.06] bg-white px-4 text-[14px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
              >
                <RefreshCw className="h-4 w-4" />
                Run renewal test
              </Button>
            ) : undefined
          }
        />

        {renderContent()}
      </PortalDataCard>
    </PortalPage>
  );
}

export const AdminURNs = AdminProducts;
