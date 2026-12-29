import type { Model } from '@common-model';

export interface QueryDashboardRequest {
  readonly query: Model.DashboardQuery;
  readonly page: { readonly limit: number; readonly continuation: string | null };
}

export interface QueryDashboardResponse {
  readonly rows: readonly Model.DashboardCallRow[];
  readonly total: number;
  readonly continuation: string | null;
}
