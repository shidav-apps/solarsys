import type { CallableRequest } from 'firebase-functions/v2/https';
import type { Api } from '@common-model';

export interface BackendApi {
  getApplicationMetadata(): Promise<Api.GetApplicationMetadataResponse>;
  getDashboardCounts(request: Api.GetDashboardCountsRequest): Promise<Api.GetDashboardCountsResponse>;
  queryDashboard(request: Api.QueryDashboardRequest): Promise<Api.QueryDashboardResponse>;
}

export type BackendAuth = CallableRequest<unknown>['auth'];

export type BackendApiFactory = (
  auth: BackendAuth,
  signal?: AbortSignal
) => BackendApi;
