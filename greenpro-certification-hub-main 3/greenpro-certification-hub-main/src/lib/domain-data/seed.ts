import type {
  Category,
  CertifiedProduct,
  Manufacturer,
  Payment,
  ProductRequest,
  RejectedProduct,
  SimpleProduct,
  TestRenewalProduct,
  UncertifiedManufacturer,
} from "./types";
import { parseAmount } from "./utils";

export const SEED_MANUFACTURERS: Manufacturer[] = [
  { id: 1, gpsc: "GPSC-000", name: "A B Composites Pvt Ltd", initial: "ABC", active: false, verified: true },
  { id: 2, gpsc: "GPSC-640", name: "A B Composites Pvt Ltd.", initial: "ABC", active: false, verified: true },
  { id: 3, gpsc: "GPSC-561", name: "A One Ispat Pvt Ltd", initial: "AOI", active: false, verified: true },
  { id: 4, gpsc: "GPSC-504", name: "A One Steels India Private Limited", initial: "AOS", active: true, verified: true },
  { id: 5, gpsc: "GPSC-719", name: "A S Building Solutions Pvt Ltd", initial: "ASB", active: false, verified: true },
  { id: 6, gpsc: "GPSC-320", name: "Astral Limited", initial: "AST", active: true, verified: true },
  { id: 7, gpsc: "", name: "EcoBuild Corp", initial: "ECO", active: false, verified: false },
  { id: 8, gpsc: "", name: "GreenSteel India Pvt Ltd", initial: "GSI", active: false, verified: false },
];

export const SEED_UNCERTIFIED_MANUFACTURERS: UncertifiedManufacturer[] = [
  {
    id: "mfr-1",
    name: "prabha vendor",
    urns: [
      {
        urn: "URN-20260604055940",
        createdDate: "04-06-2026",
        status: "Pending",
        eois: [
          {
            id: "e1",
            eoiNumber: "GPPMI003031",
            clientName: "prabha vendor",
            product: "aditya birla",
            category: "Cleaning Products",
            date: "04-06-2026",
            status: "Pending",
          },
        ],
      },
      {
        urn: "URN-20260604055941",
        createdDate: "04-06-2026",
        status: "Submitted",
        eois: [
          {
            id: "e2",
            eoiNumber: "GPPMI003032",
            clientName: "prabha vendor",
            product: "floor cleaner pro",
            category: "Cleaning Products",
            date: "03-06-2026",
            status: "Submitted",
          },
          {
            id: "e3",
            eoiNumber: "GPPMI003033",
            clientName: "prabha vendor",
            product: "glass shine",
            category: "Cleaning Products",
            date: "02-06-2026",
            status: "Pending",
          },
        ],
      },
    ],
  },
  {
    id: "mfr-2",
    name: "Milton Company Hyderabad",
    urns: [
      {
        urn: "URN-20260325115842",
        createdDate: "25-03-2026",
        status: "Pending",
        eois: [
          {
            id: "e4",
            eoiNumber: "GPASL139082",
            clientName: "Milton Company Hyderabad",
            product: "FILLX SFEG",
            category: "Construction Chemicals",
            date: "25-03-2026",
            status: "Pending",
          },
        ],
      },
    ],
  },
  {
    id: "mfr-3",
    name: "Astral Limited",
    urns: [
      {
        urn: "URN-20260320112233",
        createdDate: "20-03-2026",
        status: "Submitted",
        eois: [
          {
            id: "e5",
            eoiNumber: "GPASL139078",
            clientName: "Astral Limited",
            product: "BONDTITE UNIWELD",
            category: "Construction Chemicals",
            date: "20-03-2026",
            status: "Submitted",
          },
          {
            id: "e6",
            eoiNumber: "GPASL139067",
            clientName: "Astral Limited",
            product: "BONDTITE EDGE 787",
            category: "Construction Chemicals",
            date: "19-03-2026",
            status: "Submitted",
          },
        ],
      },
      {
        urn: "URN-20260318105522",
        createdDate: "18-03-2026",
        status: "Pending",
        eois: [
          {
            id: "e7",
            eoiNumber: "GPASL139045",
            clientName: "Astral Limited",
            product: "ECO CEMENT A",
            category: "Cement",
            date: "18-03-2026",
            status: "Pending",
          },
        ],
      },
    ],
  },
  {
    id: "mfr-4",
    name: "EcoBuild Corp",
    urns: [
      {
        urn: "URN-20260315098811",
        createdDate: "15-03-2026",
        status: "Submitted",
        eois: [
          {
            id: "e8",
            eoiNumber: "GPASL139044",
            clientName: "EcoBuild Corp",
            product: "ECO CEMENT B",
            category: "Cement",
            date: "15-03-2026",
            status: "Submitted",
          },
        ],
      },
    ],
  },
  {
    id: "mfr-5",
    name: "GreenSteel India",
    urns: [
      {
        urn: "URN-20260312087766",
        createdDate: "12-03-2026",
        status: "Pending",
        eois: [
          {
            id: "e10",
            eoiNumber: "GPASL139033",
            clientName: "GreenSteel India",
            product: "GS REBAR 10MM",
            category: "Steel",
            date: "12-03-2026",
            status: "Pending",
          },
        ],
      },
    ],
  },
  {
    id: "mfr-6",
    name: "TileMax Industries",
    urns: [
      {
        urn: "URN-20260310076655",
        createdDate: "10-03-2026",
        status: "Submitted",
        eois: [
          {
            id: "e11",
            eoiNumber: "GPASL139019",
            clientName: "TileMax Industries",
            product: "PORCELAIN TILE 800x800",
            category: "Tiles",
            date: "10-03-2026",
            status: "Submitted",
          },
        ],
      },
    ],
  },
];

export const SEED_CERTIFIED_PRODUCTS: CertifiedProduct[] = [
  {
    id: 1,
    eoi: "GPASL138950",
    urn: "URN-20260310",
    manufacturer: "Astral Limited",
    product: "BONDCRETE",
    gpsc: "GPSC-640",
    category: "Construction Chemicals",
    validTill: "2027-03-10",
    status: "Certified",
  },
  {
    id: 2,
    eoi: "GPASL138920",
    urn: "URN-20260308",
    manufacturer: "A One Steels",
    product: "GS REBAR 10MM",
    gpsc: "GPSC-504",
    category: "Steel",
    validTill: "2027-03-08",
    status: "Certified",
  },
  {
    id: 3,
    eoi: "GPASL138880",
    urn: "URN-20260305",
    manufacturer: "EcoBuild Corp",
    product: "ECO PLASTER",
    gpsc: "GPSC-719",
    category: "Building Materials",
    validTill: "2026-06-05",
    status: "Expiring Soon",
  },
  {
    id: 4,
    eoi: "GPASL138800",
    urn: "URN-20260228",
    manufacturer: "GreenSteel India",
    product: "BIO CEMENT",
    gpsc: "GPSC-561",
    category: "Cement",
    validTill: "2025-12-28",
    status: "Expired",
  },
];

export const SEED_VERIFIED_PRODUCTS: SimpleProduct[] = [
  { id: 1, eoi: "GPASL139100", product: "BONDTITE UNIWELD", manufacturer: "Astral Limited", category: "Construction Chemicals", date: "20-03-2026", status: "Verified" },
  { id: 2, eoi: "GPASL139088", product: "ECO PLASTER", manufacturer: "EcoBuild Corp", category: "Building Materials", date: "18-03-2026", status: "Verified" },
  { id: 3, eoi: "GPASL139075", product: "GS REBAR 10MM", manufacturer: "GreenSteel India", category: "Steel", date: "15-03-2026", status: "Verified" },
];

export const SEED_UNVERIFIED_PRODUCTS: SimpleProduct[] = [
  { id: 1, eoi: "GPPMI003031", product: "aditya birla", manufacturer: "prabha vendor", category: "Cleaning Products", date: "04-06-2026", status: "Unverified" },
  { id: 2, eoi: "GPASL139082", product: "FILLX SFEG", manufacturer: "Milton Company Hyderabad", category: "Construction Chemicals", date: "25-03-2026", status: "Unverified" },
  { id: 3, eoi: "GPASL139019", product: "PORCELAIN TILE 800x800", manufacturer: "TileMax Industries", category: "Tiles", date: "10-03-2026", status: "Unverified" },
];

export const SEED_REJECTED_PRODUCTS: RejectedProduct[] = [
  { id: 1, eoi: "GPASL138701", product: "LOW GRADE CEMENT", manufacturer: "Sample Corp", category: "Cement", date: "01-03-2026", status: "Rejected", reason: "Incomplete documentation" },
  { id: 2, eoi: "GPASL138650", product: "TEST TILE A", manufacturer: "TileMax Industries", category: "Tiles", date: "28-02-2026", status: "Rejected", reason: "Failed performance criteria" },
];

export const SEED_TEST_RENEWAL_PRODUCTS: TestRenewalProduct[] = [
  { id: 1, eoi: "GPASL138800", product: "BIO CEMENT", manufacturer: "GreenSteel India", urn: "URN-20260228", expiry: "2025-12-28", status: "Due for renewal" },
  { id: 2, eoi: "GPASL138880", product: "ECO PLASTER", manufacturer: "EcoBuild Corp", urn: "URN-20260305", expiry: "2026-06-05", status: "Renewal in progress" },
];

export const SEED_PRODUCT_REQUESTS: ProductRequest[] = [
  { id: 1, requestId: "REQ-2026-0412", product: "GREEN MORTAR MIX", manufacturer: "EcoBuild Corp", type: "New certification", date: "04-06-2026", status: "Pending" },
  { id: 2, requestId: "REQ-2026-0398", product: "VITRIFIED TILE 300x300", manufacturer: "TileMax Industries", type: "Category change", date: "03-06-2026", status: "Under review" },
  { id: 3, requestId: "REQ-2026-0385", product: "floor cleaner pro", manufacturer: "prabha vendor", type: "Document resubmit", date: "02-06-2026", status: "Pending" },
];

const rawPayments = [
  { id: 1, txnId: "TXN-2026-0042", manufacturer: "Astral Limited", amount: "₹45,000", date: "25-03-2026", method: "Bank Transfer", status: "Paid" as const, type: "Certification" as const },
  { id: 2, txnId: "TXN-2026-0041", manufacturer: "EcoBuild Corp", amount: "₹30,000", date: "22-03-2026", method: "UPI", status: "Pending" as const, type: "Registration" as const },
  { id: 3, txnId: "TXN-2026-0040", manufacturer: "GreenSteel India", amount: "₹60,000", date: "20-03-2026", method: "Bank Transfer", status: "Paid" as const, type: "Certification" as const },
  { id: 4, txnId: "TXN-2026-0039", manufacturer: "A One Steels", amount: "₹25,000", date: "18-03-2026", method: "Cheque", status: "Overdue" as const, type: "Renewal" as const },
];

export const SEED_PAYMENTS: Payment[] = rawPayments.map((p) => ({
  ...p,
  amountValue: parseAmount(p.amount),
}));

export const SEED_CATEGORIES: Category[] = [
  { id: 1, categoryId: 40, name: "Architectural Films", image: null, rawMaterials: ["Elimination of Hazardous Substances", "Recycled Content", "Regional Materials"], active: true },
  { id: 2, categoryId: 1, name: "Architectural Products", image: null, rawMaterials: ["Elimination of Hazardous Substances", "Recycled Content", "Regional Materials"], active: true },
  { id: 3, categoryId: 36, name: "Automotive Steel", image: null, rawMaterials: ["Elimination of Hazardous Substances", "Recycled Content", "Regional Materials"], active: true },
  { id: 4, categoryId: 12, name: "Cement", image: null, rawMaterials: ["Optimization of Raw Mix", "Utilization of Alternative Raw Materials", "Additives"], active: true },
  { id: 5, categoryId: 8, name: "Construction Chemicals", image: null, rawMaterials: ["Elimination of Hazardous Substances", "Recycled Content"], active: true },
  { id: 6, categoryId: 15, name: "Electrical Equipment", image: null, rawMaterials: ["Recycled Content", "Regional Materials"], active: false },
  { id: 7, categoryId: 22, name: "Glass Products", image: null, rawMaterials: ["Recycled Content", "Regional Materials", "Rapidly Renewable Materials"], active: true },
  { id: 8, categoryId: 29, name: "Paints & Coatings", image: null, rawMaterials: ["Elimination of Hazardous Substances", "Elimination of Prohibited Solvents"], active: true },
];
