import api from '@/utils/api';

export type ProductNameChangeRequestPayload = {
  productId: string;
  urnNo?: string;
  eoiNo?: string;
  currentName: string;
  requestedName: string;
  reason: string;
};

export async function submitProductNameChangeRequest(
  payload: ProductNameChangeRequestPayload
): Promise<{ success?: boolean; message?: string; data?: unknown }> {
  return api.post('/api/vendor/requests', payload);
}
