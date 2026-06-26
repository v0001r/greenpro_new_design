"use client";

import RenewProductsHierarchyPage from "@/components/products/renew/RenewProductsHierarchyPage";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PortalListPage } from "@/components/portal/portal-list-page";
import RenewProductsFiltersBar, {
  EMPTY_RENEW_PRODUCTS_FILTERS,
  type RenewProductsFilters,
} from "@/components/filters/RenewProductsFiltersBar";
import {
  RenewProductViewDrawer,
  type RenewProductView,
} from "@/components/products/RenewProductViewDrawer";
import {
  RenewProductEditDrawer,
  type RenewProductForEdit,
  type RenewProductEditFormValues,
} from "@/components/products/RenewProductEditDrawer";
import { toast } from "@/lib/toast";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import {
  RenewProductsTable,
  type RenewProductRow,
  type RenewProductSortKey,
  type RenewProductSortDir,
} from "@/components/products/RenewProductsTable";
import { nextAdminRoute } from "@/lib/adminBasePath";

const RENEW_PRODUCTS: RenewProductRow[] = [
  {
    id: "1",
    eoiNo: "GPGH900006",
    name: "Everklin - Ultra",
    category: "Cleaning Chemicals",
    state: "Karnataka",
    manufacturingUnits: "1",
    addedOn: "16 April, 2024",
    urnNumber: "URN-20240416161159",
    productStatus: "Certified",
    productDetails: [
      "Low Volatile Organic Compounds",
      "Absence of hazardous substances",
      "Procures raw materials regionally",
    ],
    vendorName: "Naveen",
    vendorEmail: "ghg@yopmail.com",
    vendorPhone: "8331234567",
    appliedEois: "8",
    gstNo: "22AAAAA0000A1S2",
    vendorStatus: "Active",
    company: "Miraki Technologies",
    designation: "Quality Analyst",
    validTillDate: "04-09-2025",
  },
  {
    id: "2",
    eoiNo: "EOI-2024-011",
    name: "Wind Turbine 1.5MW",
    category: "Wind",
    state: "Tamil Nadu",
    manufacturingUnits: "Unit B, Chennai",
    addedOn: "2024-05-02",
    urnNumber: "URN-20240502103011",
    productStatus: "Certified",
    productDetails: ["—"],
    vendorName: "Eco Power Solutions",
    vendorEmail: "info@ecopower.com",
    vendorPhone: "8765432109",
    appliedEois: "3",
    gstNo: "29BBBBB1111B2Z3",
    vendorStatus: "Active",
    company: "Eco Power Solutions",
    designation: "Manager",
    validTillDate: "10-11-2026",
  },
  {
    id: "3",
    eoiNo: "EOI-2024-012",
    name: "LED Street Light",
    category: "Lighting",
    state: "Maharashtra",
    manufacturingUnits: "Unit C, Mumbai",
    addedOn: "2024-04-25",
    urnNumber: "URN-20240425124455",
    productStatus: "Certified",
    productDetails: ["—"],
    vendorName: "Sustainable Energy Ltd",
    vendorEmail: "sales@sustenergy.co.in",
    vendorPhone: "7654321098",
    appliedEois: "5",
    gstNo: "27CCCCC2222C3X4",
    vendorStatus: "Active",
    company: "Sustainable Energy Ltd",
    designation: "Engineer",
    validTillDate: "15-08-2026",
  },
  {
    id: "4",
    eoiNo: "EOI-2024-013",
    name: "Air Quality Monitor",
    category: "Monitoring",
    state: "Karnataka",
    manufacturingUnits: "Unit A, Bengaluru",
    addedOn: "2024-03-18",
    urnNumber: "URN-20240318112233",
    productStatus: "Certified",
    productDetails: ["Sensor calibration ready", "Low power consumption"],
    vendorName: "Bharath Sensors",
    vendorEmail: "hello@bharathsensors.in",
    vendorPhone: "9000011111",
    appliedEois: "1",
    gstNo: "29DDDDD1234D1Z5",
    vendorStatus: "Active",
    company: "Bharath Sensors Pvt Ltd",
    designation: "Technician",
    validTillDate: "22-12-2026",
  },
  {
    id: "5",
    eoiNo: "EOI-2024-014",
    name: "Solar Water Heater",
    category: "Solar",
    state: "Tamil Nadu",
    manufacturingUnits: "Unit B, Coimbatore",
    addedOn: "12 April, 2024",
    urnNumber: "URN-20240412104510",
    productStatus: "Certified",
    productDetails: ["High efficiency storage tank", "Durable insulation"],
    vendorName: "SunRise Thermal",
    vendorEmail: "sales@sunrisethermal.com",
    vendorPhone: "9000022222",
    appliedEois: "2",
    gstNo: "33EEEEE2345E2Z6",
    vendorStatus: "Active",
    company: "SunRise Thermal Pvt Ltd",
    designation: "Manager",
    validTillDate: "05-09-2025",
  },
  {
    id: "6",
    eoiNo: "EOI-2024-015",
    name: "Industrial Filter Unit",
    category: "Cleaning Chemicals",
    state: "Maharashtra",
    manufacturingUnits: "Unit C, Pune",
    addedOn: "2024-06-07",
    urnNumber: "URN-20240607115544",
    productStatus: "Certified",
    productDetails: ["HEPA filtration", "Easy maintenance"],
    vendorName: "CleanAir Works",
    vendorEmail: "support@cleanairworks.in",
    vendorPhone: "9000033333",
    appliedEois: "4",
    gstNo: "27FFFFF3456F3Z7",
    vendorStatus: "Active",
    company: "CleanAir Works LLP",
    designation: "Quality Analyst",
    validTillDate: "18-01-2027",
  },
  {
    id: "7",
    eoiNo: "EOI-2024-016",
    name: "Wind Energy Controller",
    category: "Wind",
    state: "Gujarat",
    manufacturingUnits: "Unit D, Ahmedabad",
    addedOn: "2024-02-22",
    urnNumber: "URN-20240222101001",
    productStatus: "Certified",
    productDetails: ["Load balancing enabled", "Grid friendly output"],
    vendorName: "Enviro Systems",
    vendorEmail: "info@envirosystems.in",
    vendorPhone: "9000044444",
    appliedEois: "2",
    gstNo: "24GGGGG4567G4Z8",
    vendorStatus: "Active",
    company: "Enviro Systems Pvt Ltd",
    designation: "Engineer",
    validTillDate: "30-04-2026",
  },
  {
    id: "8",
    eoiNo: "EOI-2024-017",
    name: "Water Purifier RO",
    category: "Water",
    state: "Telangana",
    manufacturingUnits: "Unit E, Hyderabad",
    addedOn: "18 May, 2024",
    urnNumber: "URN-20240518123344",
    productStatus: "Certified",
    productDetails: ["Multi-stage purification", "Low TDS output"],
    vendorName: "AquaGuard Tech",
    vendorEmail: "aqua@aquaguardtech.com",
    vendorPhone: "9000055555",
    appliedEois: "6",
    gstNo: "36HHHHH5678H5Z9",
    vendorStatus: "Active",
    company: "AquaGuard Tech Pvt Ltd",
    designation: "Manager",
    validTillDate: "01-08-2026",
  },
  {
    id: "9",
    eoiNo: "EOI-2024-018",
    name: "LED High Bay Light",
    category: "Lighting",
    state: "Maharashtra",
    manufacturingUnits: "Unit F, Nagpur",
    addedOn: "2024-05-28",
    urnNumber: "URN-20240528123456",
    productStatus: "Certified",
    productDetails: ["Energy efficient driver", "Long lifespan"],
    vendorName: "Sparq Lights",
    vendorEmail: "contact@sparqlights.in",
    vendorPhone: "9000066666",
    appliedEois: "1",
    gstNo: "27IIIII6789I6Z0",
    vendorStatus: "Active",
    company: "Sparq Lights Pvt Ltd",
    designation: "Engineer",
    validTillDate: "14-03-2027",
  },
  {
    id: "10",
    eoiNo: "EOI-2024-019",
    name: "Smart Meter Interface",
    category: "Monitoring",
    state: "Karnataka",
    manufacturingUnits: "Unit A, Mysuru",
    addedOn: "2024-01-30",
    urnNumber: "URN-20240130111122",
    productStatus: "Certified",
    productDetails: ["Secure communication", "Low latency readings"],
    vendorName: "MeterLink",
    vendorEmail: "team@meterlink.in",
    vendorPhone: "9000077777",
    appliedEois: "2",
    gstNo: "29JJJJJ7890J7Z1",
    vendorStatus: "Active",
    company: "MeterLink Technologies",
    designation: "Quality Analyst",
    validTillDate: "25-11-2026",
  },
  {
    id: "11",
    eoiNo: "EOI-2024-020",
    name: "Solar Module 550W",
    category: "Solar",
    state: "Tamil Nadu",
    manufacturingUnits: "Unit B, Salem",
    addedOn: "2024-06-20",
    urnNumber: "URN-20240620121212",
    productStatus: "Certified",
    productDetails: ["Enhanced durability coating", "High conversion rate"],
    vendorName: "SunRise Thermal",
    vendorEmail: "sales@sunrisethermal.com",
    vendorPhone: "9000022222",
    appliedEois: "3",
    gstNo: "33EEEEE2345E2Z6",
    vendorStatus: "Active",
    company: "SunRise Thermal Pvt Ltd",
    designation: "Manager",
    validTillDate: "05-01-2027",
  },
  {
    id: "12",
    eoiNo: "EOI-2024-021",
    name: "Wind Turbine 2MW Controller",
    category: "Wind",
    state: "Gujarat",
    manufacturingUnits: "Unit D, Surat",
    addedOn: "10 July, 2024",
    urnNumber: "URN-20240710131313",
    productStatus: "Certified",
    productDetails: ["Optimized yaw control", "Stable output characteristics"],
    vendorName: "Enviro Systems",
    vendorEmail: "info@envirosystems.in",
    vendorPhone: "9000044444",
    appliedEois: "5",
    gstNo: "24GGGGG4567G4Z8",
    vendorStatus: "Active",
    company: "Enviro Systems Pvt Ltd",
    designation: "Engineer",
    validTillDate: "19-06-2027",
  },
  {
    id: "13",
    eoiNo: "EOI-2024-022",
    name: "RO Water Filter Premium",
    category: "Water",
    state: "Telangana",
    manufacturingUnits: "Unit E, Warangal",
    addedOn: "2024-03-05",
    urnNumber: "URN-20240305141414",
    productStatus: "Certified",
    productDetails: ["Removes impurities effectively", "Compact design"],
    vendorName: "AquaGuard Tech",
    vendorEmail: "aqua@aquaguardtech.com",
    vendorPhone: "9000055555",
    appliedEois: "2",
    gstNo: "36HHHHH5678H5Z9",
    vendorStatus: "Active",
    company: "AquaGuard Tech Pvt Ltd",
    designation: "Engineer",
    validTillDate: "06-02-2027",
  },
  {
    id: "14",
    eoiNo: "EOI-2024-023",
    name: "Cleaning Chemicals - Industrial",
    category: "Cleaning Chemicals",
    state: "Karnataka",
    manufacturingUnits: "Unit A, Hubli",
    addedOn: "2024-04-11",
    urnNumber: "URN-20240411151515",
    productStatus: "Certified",
    productDetails: ["Bio-compatible formula", "Effective stain removal"],
    vendorName: "CleanAir Works",
    vendorEmail: "support@cleanairworks.in",
    vendorPhone: "9000033333",
    appliedEois: "4",
    gstNo: "27FFFFF3456F3Z7",
    vendorStatus: "Active",
    company: "CleanAir Works LLP",
    designation: "Quality Analyst",
    validTillDate: "09-10-2026",
  },
  {
    id: "15",
    eoiNo: "EOI-2024-024",
    name: "Street Light Driver",
    category: "Lighting",
    state: "Maharashtra",
    manufacturingUnits: "Unit F, Kolhapur",
    addedOn: "2024-06-30",
    urnNumber: "URN-20240630161616",
    productStatus: "Certified",
    productDetails: ["Stable current regulation", "Overvoltage protection"],
    vendorName: "Sparq Lights",
    vendorEmail: "contact@sparqlights.in",
    vendorPhone: "9000066666",
    appliedEois: "1",
    gstNo: "27IIIII6789I6Z0",
    vendorStatus: "Active",
    company: "Sparq Lights Pvt Ltd",
    designation: "Engineer",
    validTillDate: "21-12-2027",
  },
];

function RenewProductsPageLegacy() {
  const router = useRouter();
  const [products, setProducts] = useState<RenewProductRow[]>(RENEW_PRODUCTS);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<RenewProductsFilters>(
    EMPTY_RENEW_PRODUCTS_FILTERS
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortKey, setSortKey] = useState<RenewProductSortKey>("addedOn");
  const [sortDir, setSortDir] = useState<RenewProductSortDir>("desc");
  const [viewProduct, setViewProduct] = useState<RenewProductView | null>(null);
  const [editProduct, setEditProduct] = useState<RenewProductForEdit | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const categoryOptions = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return unique.sort().map((v) => ({ value: v, label: v }));
  }, [products]);

  const stateOptions = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => (p.state ?? "").trim()).filter(Boolean)));
    return unique.sort().map((v) => ({ value: v, label: v }));
  }, [products]);

  const addedOnToYmd = (val: string): string => {
    // supports "YYYY-MM-DD" and "16 April, 2024"
    if (!val) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    const m = val.match(/^\s*(\d{1,2})\s+([A-Za-z]+),\s+(\d{4})\s*$/);
    if (!m) return "";
    const day = Number(m[1]);
    const monthName = m[2].toLowerCase();
    const year = Number(m[3]);
    const monthIndex: Record<string, number> = {
      january: 0,
      february: 1,
      march: 2,
      april: 3,
      may: 4,
      june: 5,
      july: 6,
      august: 7,
      september: 8,
      october: 9,
      november: 10,
      december: 11,
    };
    const idx = monthIndex[monthName];
    if (idx === undefined) return "";
    const ts = Date.UTC(year, idx, day);
    return new Date(ts).toISOString().slice(0, 10);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.eoiNo.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.manufacturingUnits.toLowerCase().includes(q);

      const matchesCategory = !filters.category || p.category === filters.category;
      const matchesState = !filters.state || p.state === filters.state;
      const matchesAddedOn =
        !filters.addedOn || addedOnToYmd(p.addedOn) === filters.addedOn;

      return matchesSearch && matchesCategory && matchesState && matchesAddedOn;
    });
  }, [products, search, filters]);

  const sortedProducts = useMemo(() => {
    const data = [...filteredProducts];
    if (!sortKey) return data;

    return data.sort((a, b) => {
      const getVal = (p: RenewProductRow) =>
        sortKey === "index"
          ? Number(p.id)
          : sortKey === "eoiNo"
            ? p.eoiNo
            : sortKey === "name"
              ? p.name
              : sortKey === "category"
                ? p.category
                : sortKey === "manufacturingUnits"
                  ? p.manufacturingUnits
                  : p.addedOn;

      const aVal = getVal(a);
      const bVal = getVal(b);

      const cmp =
        typeof aVal === "number"
          ? (aVal as number) - (bVal as number)
          : String(aVal).localeCompare(String(bVal), undefined, { numeric: true });

      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredProducts, sortKey, sortDir]);

  const totalItems = sortedProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedProducts = sortedProducts.slice(startIndex, startIndex + pageSize);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  useEffect(() => {
    setPage((p) => (p > totalPages ? 1 : p));
  }, [totalPages]);

  const handleSortChange = (next: { key: RenewProductSortKey; dir: RenewProductSortDir }) => {
    setSortKey(next.key);
    setSortDir(next.dir);
  };

  const handleView = (row: RenewProductRow) => {
    setViewProduct({
      id: row.id,
      productName: row.name,
      eoiNo: row.eoiNo,
      addedOn: row.addedOn,
      manufacturingUnits: row.manufacturingUnits,
      urnNumber: row.urnNumber,
      category: row.category,
      productStatus: row.productStatus,
      productDetails: row.productDetails?.filter((x) => x && x !== "—") ?? [],
      vendorName: row.vendorName,
      vendorEmail: row.vendorEmail,
      vendorPhone: row.vendorPhone,
      appliedEois: row.appliedEois,
      gstNo: row.gstNo,
      vendorStatus: row.vendorStatus,
      company: row.company,
      designation: row.designation,
    });
  };

  const handleEdit = (row: RenewProductRow) => {
    const urn = String(row.urnNumber ?? "").trim();
    if (!urn) {
      toast.error("Missing URN for this renewal row.");
      return;
    }
    router.push(nextAdminRoute(`/dashboard/products/renew/urn/${encodeURIComponent(urn)}/quick-view`));
  };

  const handleExport = async () => {
    if (!ensureAdminExportHasData(sortedProducts.length)) return;

    const rows = sortedProducts.map((p, index) => ({
      "S.No": index + 1,
      "EOI No": p.eoiNo,
      Name: p.name,
      Category: p.category,
      "Manufacturing Units": p.manufacturingUnits,
    }));
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Renew Products");
    const safeDate = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `renew-products-${safeDate}.xlsx`);
  };

  return (
    <>
      <PortalListPage
        breadcrumbLabel="Renew Products"
        title="Renew Products"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by EOI, name, category..."
        onExport={() => void handleExport()}
        showAdd={false}
        showFilters
        filtersOpen={filtersOpen}
        onFiltersClick={() => setFiltersOpen((v) => !v)}
        filtersActive={
          Boolean(filters.category || filters.state || filters.addedOn)
        }
        activeFilterCount={
          (filters.category ? 1 : 0) +
          (filters.state ? 1 : 0) +
          (filters.addedOn ? 1 : 0)
        }
        filterPanel={
          <RenewProductsFiltersBar
            value={filters}
            onChange={setFilters}
            onSearch={() => setPage(1)}
            onReset={() => setFilters(EMPTY_RENEW_PRODUCTS_FILTERS)}
            categoryOptions={categoryOptions}
            stateOptions={stateOptions}
            title="Filters"
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            showButton={false}
            showPanel
          />
        }
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={paginatedProducts.length}
      >
        <RenewProductsTable
          products={paginatedProducts}
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={handleSortChange}
          onView={handleView}
          onEdit={handleEdit}
          startIndex={startIndex}
        />
      </PortalListPage>

      <RenewProductViewDrawer
        open={!!viewProduct}
        product={viewProduct}
        onClose={() => setViewProduct(null)}
      />

      <RenewProductEditDrawer
        open={!!editProduct}
        product={editProduct}
        onClose={() => setEditProduct(null)}
        onSave={(values: RenewProductEditFormValues) => {
          setProducts((prev) =>
            prev.map((p) =>
              p.id === editProduct?.id
                ? {
                    ...p,
                    name: values.productName.trim() || p.name,
                    validTillDate: values.validTillDate || p.validTillDate,
                    productDetails: values.productDescription
                      .split("\n")
                      .map((l) => l.replace(/^\s*\d+\.\s*/, "").trim())
                      .filter(Boolean),
                  }
                : p
            )
          );
          toast.success("Renew product updated successfully");
        }}
      />
    </>
  );
}

export default function RenewProductsPage() {
  return <RenewProductsHierarchyPage />;
}

