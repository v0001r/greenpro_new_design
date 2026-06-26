import api from '@/utils/api';
import type { ProgressTracking } from '@/lib/vendorDashboardProgress';
import { fetchVendorDashboard } from '@/lib/fetchVendorDashboard';
import { fetchVendorDashboardApplications } from '@/lib/vendorDashboardApplications';

export type {
  ApplicationRow,
  ApplicationsAndUrnsResponse,
  OverallVariant,
} from '@/lib/vendorDashboardApplications';

export type {
  ProgressActionRow,
  ProgressStepRow,
  ProgressStepStatus,
  ProgressTimelineRow,
  ProgressTracking,
} from '@/lib/vendorDashboardProgress';

export { fetchVendorDashboard } from '@/lib/fetchVendorDashboard';
export { fetchVendorDashboardOverview } from '@/lib/vendorDashboardOverviewApi';

export interface VendorProfileUpdatePayload {
  companyName: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  companyLogo?: File | null;
  gstDocument?: File | null;
  panDocument?: File | null;
  /** Same PAN document URL as `pan` / pan document when keeping existing file (backend expects this field). */
  panNumber?: string;
  removeCompanyLogo?: boolean;
  removeGstDocument?: boolean;
  removePanDocument?: boolean;
}

/** PATCH /api/vendor/contacts — JSON body (snake_case keys inside each person). */
export type VendorContactPersonApi = {
  name: string;
  email_id: string;
  phone_number: string;
  designation: string;
};

export type VendorContactsUpdatePayload = {
  technicalContact: VendorContactPersonApi;
  marketingContact: VendorContactPersonApi;
};

export type VendorContactsPhoneDialOptions = {
  technicalPhoneDial: string;
  marketingPhoneDial: string;
};

export function buildVendorContactsApiPayload(
  values: {
    technicalContactName: string;
    technicalContactEmail: string;
    technicalContactPhone: string;
    technicalContactDesignation: string;
    marketingContactName: string;
    marketingContactEmail: string;
    marketingContactPhone: string;
    marketingContactDesignation: string;
  },
  dials: VendorContactsPhoneDialOptions
): VendorContactsUpdatePayload {
  const techDigits = values.technicalContactPhone.replace(/\D/g, "");
  const mktDigits = values.marketingContactPhone.replace(/\D/g, "");
  return {
    technicalContact: {
      name: values.technicalContactName.trim(),
      email_id: values.technicalContactEmail.trim(),
      phone_number: `${dials.technicalPhoneDial}${techDigits}`,
      designation: values.technicalContactDesignation.trim(),
    },
    marketingContact: {
      name: values.marketingContactName.trim(),
      email_id: values.marketingContactEmail.trim(),
      phone_number: `${dials.marketingPhoneDial}${mktDigits}`,
      designation: values.marketingContactDesignation.trim(),
    },
  };
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface DashboardData {
  products: {
    product_count: number;
  };
  certifiedProducts: {
    certified_product_count: number;
  };
  paymentPendingAmount: {
    payment_pending_amount: number | null;
  };
  partners: {
    partner_count: number;
  };
  upcomingEventsCount: {
    upcoming_events_count: number;
  };
  latestUrn: Array<{
    urn_no: string;
    urn_status: number;
    product_status: number;
  }>;
  latestEoi: Array<{
    eoi_no: string;
    product_name: string;
    product_status: number;
  }>;
  progressTracking: ProgressTracking | null;
}

export const vendorService = {
  getProfile: async () => {
    return api.get('/api/vendor/profile');
  },

  updateProfile: async (data: VendorProfileUpdatePayload) => {
    const fd = new FormData();
    fd.append('companyName', data.companyName);
    fd.append('name', data.name);
    fd.append('designation', data.designation);
    fd.append('email', data.email);
    fd.append('mobile', data.mobile);
    if (data.companyLogo) fd.append('companyLogo', data.companyLogo);
    if (data.gstDocument) fd.append('gstDocument', data.gstDocument);
    if (data.panDocument) fd.append('panDocument', data.panDocument);
    if (data.panNumber != null && String(data.panNumber).trim() !== '') {
      fd.append('panNumber', String(data.panNumber).trim());
    }
    if (data.removeCompanyLogo) fd.append('removeCompanyLogo', 'true');
    if (data.removeGstDocument) fd.append('removeGstDocument', 'true');
    if (data.removePanDocument) fd.append('removePanDocument', 'true');
    return api.patch('/api/vendor/profile', fd);
  },

  updateContacts: async (body: VendorContactsUpdatePayload) => {
    return api.patch('/api/vendor/contacts', body);
  },

  changePassword: async (data: ChangePasswordDto) => {
    return api.patch('/api/vendor/change-password', data);
  },

  getDashboard: fetchVendorDashboard,
  getApplicationsAndUrns: fetchVendorDashboardApplications,
};
