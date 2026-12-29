import type { Model } from '@common-model';

export interface GetDashboardCountsRequest {
  readonly scheduled: { readonly fromUtc: string; readonly toUtcExclusive: string };
}

export interface GetDashboardCountsResponse {
  readonly counts: Model.DashboardCounts;
}
