import api from '@/utils/api';

export interface Partner {
  _id?: string;
  name: string;
  email: string;
  mobile: string;
  password?: string;
  status?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePartnerDto {
  name: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
}

export interface UpdatePartnerDto {
  name: string;
  email: string;
  mobile: string;
  password?: string;
  confirmPassword?: string;
}

export interface TogglePartnerStatusDto {
  partnerId: string; // API expects partnerId not id
  currentStatus: number; // API expects currentStatus (0 or 1) not status (boolean)
}

export interface GetPartnersParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface PartnersResponse {
  data: Partner[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const partnerService = {
  /**
   * Get all partners with pagination and search
   */
  getPartners: async (params?: GetPartnersParams): Promise<PartnersResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search && params.search.trim() !== '') {
      queryParams.append('search', params.search.trim());
    }
    
    const queryString = queryParams.toString();
    return api.get(`/partners${queryString ? `?${queryString}` : ''}`);
  },

  /**
   * Get a single partner by ID
   */
  getPartnerById: async (id: string): Promise<Partner> => {
    return api.get(`/partners/${id}`);
  },

  /**
   * Create a new partner
   */
  createPartner: async (data: CreatePartnerDto): Promise<Partner> => {
    return api.post('/partners', data);
  },

  /**
   * Update a partner
   */
  updatePartner: async (id: string, data: UpdatePartnerDto): Promise<Partner> => {
    return api.put(`/partners/${id}`, data);
  },

  /**
   * Delete a partner (soft delete)
   */
  deletePartner: async (id: string): Promise<void> => {
    const trimmed = String(id ?? '').trim();
    if (!trimmed) throw new Error('Missing team member id');

    const attempts: Array<() => Promise<unknown>> = [
      () => api.delete(`/partners/${encodeURIComponent(trimmed)}`),
      () => api.post('/partners/delete', { partnerId: trimmed }),
      () => api.post('/partners/delete', { id: trimmed }),
      () => api.patch('/partners/status', { partnerId: trimmed, currentStatus: 2 }),
    ];

    let lastError: unknown;
    for (const attempt of attempts) {
      try {
        await attempt();
        return;
      } catch (err) {
        lastError = err;
        const status = (err as { response?: { status?: number } })?.response?.status ?? 0;
        if (status !== 404 && status !== 405 && status !== 400) break;
      }
    }

    throw lastError ?? new Error('Failed to delete team member');
  },

  /**
   * Toggle partner status
   */
  togglePartnerStatus: async (partnerId: string, currentStatus: number): Promise<Partner> => {
    return api.patch('/partners/status', { partnerId, currentStatus });
  },
};
