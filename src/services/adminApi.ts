import { getLocalEatsApiBaseUrl } from '../config/runtimeConfig';
import { getAdminAuth } from './adminAuth';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type ApprovalAction = 'approve' | 'reject' | 'suspend' | 'reinstate';
export type ApprovalStatusFilter = ApprovalStatus | 'all';
export type RiderVerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface AdminRider {
  id: string;
  full_name: string | null;
  phone: string | null;
  vehicle_type: string | null;
  verification_status: RiderVerificationStatus;
  is_online: boolean;
  status: string;
}

export interface AdminRiderListOptions {
  verification_status?: RiderVerificationStatus;
  limit?: number;
  offset?: number;
}

export interface AdminRiderListResult {
  riders: AdminRider[];
  pagination: AdminShopPagination;
}

export interface AdminIdentity {
  uid: string;
  email: string | null;
  role: 'super_admin';
  user_directory_enabled?: boolean;
  owner_overview_enabled?: boolean;
  account_growth_enabled?: boolean;
  user_directory_summaries_enabled?: boolean;
}

export type OverviewPeriod = 7 | 30;
export interface AccountGrowthData {
  as_of:string; timezone:'Africa/Johannesburg'; registered_accounts:number;
  disabled_accounts:number;recent_sign_ins:number;unknown_signup_dates:number;
  signup_series:{date:string;signups:number}[];
}
export interface OwnerOverviewData {
  as_of: string;
  days: OverviewPeriod;
  timezone: 'Africa/Johannesburg';
  period_start: string;
  period_end: string;
  profile_records: number;
  registered_auth_accounts: null;
  signup_series: null;
  shops: {total:number;approved_active:number;pending_review:number};
  orders: {total:number;pending:number;preparing:number;ready:number;collected_paid:number;cancelled:number;other:number};
  order_series: {date:string;orders:number}[];
}
export interface AdminDirectorySummary {
  uid: string;
  email: string | null;
  name: string | null;
  disabled: boolean;
}
export interface AdminDirectoryUser extends AdminDirectorySummary {
  email_verified: boolean;
  created_at: string | null;
  last_sign_in_at: string | null;
  plan: string | null;
}
export interface AdminDirectorySummaryPage {
  users: AdminDirectorySummary[];
  next_cursor: string | null;
}
export interface AdminDirectoryPage {
  users: AdminDirectoryUser[];
  next_cursor: string | null;
}

export interface AdminShopSummary {
  id: string;
  owner_id: string | null;
  name: string;
  category: string | null;
  phone: string | null;
  location: string | null;
  logo_url: string | null;
  approval_status: ApprovalStatus;
  approval_reason: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AdminShop extends AdminShopSummary {
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  opening_time: string | null;
  closing_time: string | null;
  story: string | null;
  archived_at: string | null;
}

export interface AdminShopListOptions {
  approval_status?: ApprovalStatusFilter;
  limit?: number;
  offset?: number;
}

export interface AdminShopPagination {
  limit: number;
  offset: number;
  returned: number;
}

export interface AdminShopListResult {
  shops: AdminShopSummary[];
  pagination: AdminShopPagination;
}

export interface ShopApprovalTransition {
  action: ApprovalAction;
  expected_status: ApprovalStatus;
  reason?: string;
}

interface AdminMeResponse {
  success: true;
  admin: AdminIdentity;
}

interface AdminShopListResponse {
  success: true;
  shops: AdminShopSummary[];
  pagination: AdminShopPagination;
}

interface AdminShopResponse {
  success: true;
  shop: AdminShop;
}

interface AdminRiderListResponse {
  success: true;
  riders: AdminRider[];
  pagination: AdminShopPagination;
}

interface AdminRiderResponse {
  success: true;
  rider: AdminRider;
}

interface ApiErrorPayload {
  success?: false;
  code?: string;
  error?: string;
  message?: string;
}

export class AdminApiError extends Error {
  readonly status: number | null;
  readonly code: string | null;

  constructor(message: string, status: number | null, options?: ErrorOptions, code: string | null = null) {
    super(message, options);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
  }
}

const readJsonBody = async (response: Response): Promise<unknown> => {
  const contentType = response.headers.get('content-type') ?? '';

  if (!contentType.toLowerCase().includes('application/json')) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
};

const getErrorMessage = (payload: unknown, response: Response): string => {
  if (payload && typeof payload === 'object') {
    const errorPayload = payload as ApiErrorPayload;
    const serverMessage = errorPayload.error ?? errorPayload.message;

    if (typeof serverMessage === 'string' && serverMessage.trim()) {
      return serverMessage.trim();
    }
  }

  return response.statusText || `LocalEats Admin API request failed with status ${response.status}.`;
};

const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const currentUser = getAdminAuth().currentUser;

  if (!currentUser) {
    throw new AdminApiError('Firebase sign-in is required.', 401);
  }

  // Identity is captured before the token await; stale calls must never be attributed
  // to a different account (including a late 401/403 from the original one).
  const assertCurrentRequest = () => {
    init.signal?.throwIfAborted();
    if (getAdminAuth().currentUser !== currentUser) {
      throw new AdminApiError('The admin session changed. Please retry.', null);
    }
  };
  assertCurrentRequest();
  const idToken = await currentUser.getIdToken();
  assertCurrentRequest();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  headers.set('Authorization', `Bearer fb-${idToken}`);

  if (init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;

  try {
    response = await fetch(`${getLocalEatsApiBaseUrl()}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
    });
  } catch (error) {
    assertCurrentRequest();
    throw new AdminApiError('Unable to reach the LocalEats Admin API.', null, {
      cause: error,
    });
  }

  const payload = await readJsonBody(response);
  assertCurrentRequest();

  if (!response.ok) {
    const code = payload && typeof payload === 'object' && 'code' in payload &&
      typeof payload.code === 'string' ? payload.code : null;
    throw new AdminApiError(getErrorMessage(payload, response), response.status, undefined, code);
  }

  if (payload === null) {
    throw new AdminApiError('The LocalEats Admin API returned an invalid response.', response.status);
  }

  return payload as T;
};

export const adminApi = {
  async getMe(): Promise<AdminIdentity> {
    const expectedUid = getAdminAuth().currentUser?.uid;
    const response = await request<AdminMeResponse>('/api/v1/admin/me');
    const admin = response.admin;
    if (response.success !== true || !admin || !expectedUid || admin.uid !== expectedUid ||
        admin.role !== 'super_admin' || (admin.email !== null && typeof admin.email !== 'string') ||
        [admin.user_directory_enabled, admin.owner_overview_enabled, admin.account_growth_enabled,
          admin.user_directory_summaries_enabled].some(flag => flag !== undefined && typeof flag !== 'boolean')) {
      throw new AdminApiError('The LocalEats Admin API returned an invalid identity.', null);
    }
    return admin;
  },

  async getAccountGrowth(signal?:AbortSignal):Promise<AccountGrowthData>{
    const response=await request<{success:true;growth:AccountGrowthData}>('/api/v1/admin/account-growth',{signal});
    return response.growth;
  },

  async getOwnerOverview(days: OverviewPeriod, signal?: AbortSignal, refresh=false): Promise<OwnerOverviewData> {
    const params=new URLSearchParams({days:String(days)});if(refresh)params.set("refresh","1");
    const response = await request<{success: true; overview: OwnerOverviewData}>(`/api/v1/admin/overview?${params}`, {signal});
    return response.overview;
  },

  async listUserSummaries(cursor?:string, signal?:AbortSignal):Promise<AdminDirectorySummaryPage>{
    const params=new URLSearchParams({limit:'25',view: 'summary'});if(cursor)params.set('cursor',cursor);
    return request<AdminDirectorySummaryPage>(`/api/v1/admin/users?${params}`,{signal});
  },
  async searchUserSummaries(kind:'uid'|'email', value:string, signal?:AbortSignal):Promise<AdminDirectorySummaryPage>{
    return request<AdminDirectorySummaryPage>('/api/v1/admin/users/search',{method:'POST',body:JSON.stringify({kind,value,view:'summary'}),signal});
  },
  async getUserDetails(uid:string,signal?:AbortSignal):Promise<AdminDirectoryUser>{
    const response=await request<{success:true;user:AdminDirectoryUser}>('/api/v1/admin/users/details',{method:'POST',body:JSON.stringify({uid}),signal});
    return response.user;
  },

  async listUsers(cursor?: string, signal?: AbortSignal): Promise<AdminDirectoryPage> {
    const params = new URLSearchParams({limit: '25'});
    if (cursor) params.set('cursor', cursor);
    return request<AdminDirectoryPage>(`/api/v1/admin/users?${params}`, {signal});
  },

  async searchUsers(kind: 'uid' | 'email', value: string, signal?: AbortSignal): Promise<AdminDirectoryPage> {
    return request<AdminDirectoryPage>('/api/v1/admin/users/search', {
      method: 'POST', body: JSON.stringify({kind, value}), signal,
    });
  },

  async listShops(options: AdminShopListOptions = {}, signal?: AbortSignal): Promise<AdminShopListResult> {
    const searchParams = new URLSearchParams();

    if (options.approval_status !== undefined) {
      searchParams.set('approval_status', options.approval_status);
    }
    if (options.limit !== undefined) {
      searchParams.set('limit', String(options.limit));
    }
    if (options.offset !== undefined) {
      searchParams.set('offset', String(options.offset));
    }

    const query = searchParams.toString();
    const response = await request<AdminShopListResponse>(
      `/api/v1/admin/shops${query ? `?${query}` : ''}`, { signal },
    );

    return {
      shops: response.shops,
      pagination: response.pagination,
    };
  },

  async getShop(shopId: string, signal?: AbortSignal): Promise<AdminShop> {
    const normalizedShopId = shopId.trim();

    if (!normalizedShopId) {
      throw new AdminApiError('Shop id is required.', 400);
    }

    const response = await request<AdminShopResponse>(
      `/api/v1/admin/shops/${encodeURIComponent(normalizedShopId)}`, { signal },
    );
    return response.shop;
  },

  async transitionShopApproval(
    shopId: string,
    transition: ShopApprovalTransition,
  ): Promise<AdminShop> {
    const normalizedShopId = shopId.trim();

    if (!normalizedShopId) {
      throw new AdminApiError('Shop id is required.', 400);
    }

    const response = await request<AdminShopResponse>(
      `/api/v1/admin/shops/${encodeURIComponent(normalizedShopId)}/approval`,
      {
        method: 'POST',
        body: JSON.stringify(transition),
      },
    );
    return response.shop;
  },

  async listRiders(options: AdminRiderListOptions = {}): Promise<AdminRiderListResult> {
    const searchParams = new URLSearchParams();
    if (options.verification_status !== undefined) {
      searchParams.set('verification_status', options.verification_status);
    }
    if (options.limit !== undefined) searchParams.set('limit', String(options.limit));
    if (options.offset !== undefined) searchParams.set('offset', String(options.offset));
    const query = searchParams.toString();
    const response = await request<AdminRiderListResponse>(
      `/api/v1/admin/riders${query ? `?${query}` : ''}`,
    );
    return { riders: response.riders, pagination: response.pagination };
  },

  async getRider(riderId: string): Promise<AdminRider> {
    const normalizedRiderId = riderId.trim();
    if (!normalizedRiderId) throw new AdminApiError('Rider id is required.', 400);
    const response = await request<AdminRiderResponse>(
      `/api/v1/admin/riders/${encodeURIComponent(normalizedRiderId)}`,
    );
    return response.rider;
  },

  async updateRiderVerification(
    riderId: string,
    verification_status: RiderVerificationStatus,
  ): Promise<AdminRider> {
    const normalizedRiderId = riderId.trim();
    if (!normalizedRiderId) throw new AdminApiError('Rider id is required.', 400);
    const response = await request<AdminRiderResponse>(
      `/api/v1/admin/riders/${encodeURIComponent(normalizedRiderId)}/verification`,
      { method: 'PATCH', body: JSON.stringify({ verification_status }) },
    );
    return response.rider;
  },
};
