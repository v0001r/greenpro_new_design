export type Manufacturer = {
  id: number;
  gpsc: string;
  name: string;
  initial: string;
  active: boolean;
  verified: boolean;
};

export type UncertifiedEOI = {
  id: string;
  eoiNumber: string;
  clientName: string;
  product: string;
  category: string;
  date: string;
  status: "Pending" | "Submitted" | "Approved" | "Rejected";
};

export type UncertifiedURN = {
  urn: string;
  createdDate: string;
  status: "Pending" | "Submitted" | "Active" | "Inactive";
  eois: UncertifiedEOI[];
};

export type UncertifiedManufacturer = {
  id: string;
  name: string;
  urns: UncertifiedURN[];
};

export type CertifiedProduct = {
  id: number;
  eoi: string;
  urn: string;
  manufacturer: string;
  product: string;
  gpsc: string;
  category: string;
  validTill: string;
  status: string;
};

export type SimpleProduct = {
  id: number;
  eoi: string;
  product: string;
  manufacturer: string;
  category: string;
  date: string;
  status: string;
};

export type RejectedProduct = SimpleProduct & {
  reason: string;
};

export type TestRenewalProduct = {
  id: number;
  eoi: string;
  product: string;
  manufacturer: string;
  urn: string;
  expiry: string;
  status: string;
};

export type ProductRequest = {
  id: number;
  requestId: string;
  product: string;
  manufacturer: string;
  type: string;
  date: string;
  status: string;
};

export type PaymentType = "Registration" | "Certification" | "Renewal";

export type Payment = {
  id: number;
  txnId: string;
  manufacturer: string;
  amount: string;
  amountValue: number;
  date: string;
  method: string;
  status: "Paid" | "Pending" | "Overdue";
  type: PaymentType;
};

export type Category = {
  id: number;
  categoryId: number;
  name: string;
  image: string | null;
  rawMaterials: string[];
  active: boolean;
};

export type FlatEoi = {
  id: string;
  eoiNumber: string;
  manufacturer: string;
  product: string;
  category: string;
  date: Date;
  dateLabel: string;
  status: string;
  urn?: string;
  source: "uncertified" | "verified" | "unverified" | "certified" | "rejected";
};
