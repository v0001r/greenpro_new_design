import api from '@/utils/api';
import { extractPaymentFromApiResponse } from '@/lib/paymentApiResponse';
import {
  fetchPayments as fetchPaymentsList,
  type PaymentListParams,
  parsePaymentsListResponse,
  buildPaymentsListQuery,
} from '@/lib/paymentsList';

export interface Payment {
  _id: string;
  paymentId?: number | string;
  urnNo: string;
  quoteAmount?: number;
  quoteGstAmount?: number;
  quoteTdsAmount?: number;
  quoteTotal?: number;
  proposalFile?: string;
  adminGstNo?: string;
  vendorGstNo?: string;
  paymentType: string; // e.g. 'registration', 'certification', 'renew'
  paymentMode: string; // e.g. 'neft_or_rtgs', 'cheque_or_dd'
  onlinePaymentId?: string | number;
  paymentReferenceNo?: string;
  productsToBeCertified?: string;
  paymentStatus: number; // 0=Created,1=Pending,2=Completed,3=Cancelled
  /** 0=pending, 1=approved, 2=rejected — vendor review of admin proposal */
  vendorProposalApprovalStatus?: number;
  vendor_proposal_approval_status?: number;
  proposalRejectionRemarks?: string;
  proposal_rejection_remarks?: string;
  /** Set when admin rejects submitted payment proof (paymentStatus 3) */
  paymentRejectionRemarks?: string;
  payment_rejection_remarks?: string;
  adminPaymentRejectionRemarks?: string;
  admin_payment_rejection_remarks?: string;
  createdDate?: string;
  createdAt?: string;
  updatedDate?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface PaymentsPaginationInfo {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

export interface PaymentsResult {
  payments: Payment[];
  pagination: PaymentsPaginationInfo;
}

export interface VendorProposalApprovalDto {
  paymentType: 'registration' | 'certification' | 'renew';
  vendorProposalApprovalStatus: 1 | 2;
  proposalRejectionRemarks?: string;
}

export interface UpdatePaymentDto {
  urnNo: string;
  quoteAmount?: number;
  quoteGstAmount?: number;
  quoteTdsAmount?: number;
  quoteTotal?: number;
  adminGstNo?: string;
  vendorGstNo?: string;
  paymentType?: string;
  paymentMode?: string;
  onlinePaymentId?: number | string;
  paymentReferenceNo?: string;
  paymentChequeDate?: string; // ISO date string
  productsToBeCertified?: string;
  paymentStatus?: number; // 0=Created,1=Pending,2=Completed,3=Cancelled
  urnStatus?: number;
  /** Required for renew payments when backend scopes by cycle */
  renewalCycleId?: string;
  chequeOrDdImage?: File | null;
  chequeOrDdImageFile?: File | null;
  tdsFile?: File | null;
  tdsFileUpload?: File | null;
  [key: string]: any;
}

export const paymentService = {
  /**
   * Get payments for logged-in vendor
   * API endpoint: GET /payments?page=1&limit=10&search=&status=&paymentType=&sort=
   */
  getPayments: async (
    page: number = 1,
    limit: number = 20,
    options?: {
      search?: string;
      status?: number | null;
      paymentType?: string | null;
      sort?: 'asc' | 'desc' | null;
    }
  ): Promise<PaymentsResult> => {
    const params: PaymentListParams = {
      page,
      limit,
      sort: options?.sort ?? 'desc',
    };
    const search = options?.search?.trim();
    if (search) params.search = search;
    if (options?.paymentType) {
      params.paymentType = options.paymentType as PaymentListParams['paymentType'];
    }
    if (options?.status !== undefined && options?.status !== null) {
      params.status = options.status as PaymentListParams['status'];
    }
    const { rows, pagination } = await fetchPaymentsList(params);
    return {
      payments: rows as Payment[],
      pagination,
    };
  },

  /** Typed list fetch — prefer for new code. */
  fetchPaymentsList: (params?: PaymentListParams) => fetchPaymentsList(params),

  buildPaymentsListQuery,
  parsePaymentsListResponse,

  /**
   * Update payment details for logged-in vendor
   * API endpoint: PATCH /payments/{urnNo}
   */
  /**
   * Vendor approves or rejects admin fee proposal before submitting payment proof.
   * PATCH /payments/{urnNo}/vendor-proposal-approval
   */
  setVendorProposalApproval: async (urnNo: string, data: VendorProposalApprovalDto) => {
    const response = await api.patch(`/payments/${encodeURIComponent(urnNo)}/vendor-proposal-approval`, data);
    const payment = extractPaymentFromApiResponse(response);
    return { response, payment };
  },

  updatePayment: async (urnNo: string, data: UpdatePaymentDto) => {
    const hasBinary = Object.values(data || {}).some((value) => value instanceof File);
    if (!hasBinary) {
      return api.patch(`/payments/${encodeURIComponent(urnNo)}`, data);
    }

    const form = new FormData();
    Object.entries(data || {}).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      if (value instanceof File) {
        form.append(key, value);
      } else {
        form.append(key, String(value));
      }
    });

    return api.patch(`/payments/${encodeURIComponent(urnNo)}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

