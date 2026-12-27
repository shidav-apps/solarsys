import type { CallableRequest } from 'firebase-functions/v2/https';
import type { Api } from '@common-model';
import { mockApplicationMetadata, mockDashboardCalls } from './mock/mock-data';
import { countMockDashboard, queryMockDashboard } from './mock/dashboard-query';
import { mockDelay } from './mock/mock-delay';

export interface BackendApi {
  getApplicationMetadata(): Promise<Api.GetApplicationMetadataResponse>;
  getDashboardCounts(request: Api.GetDashboardCountsRequest): Promise<Api.GetDashboardCountsResponse>;
  queryDashboard(request: Api.QueryDashboardRequest): Promise<Api.QueryDashboardResponse>;
}

export function api<T>(_auth: CallableRequest<T>['auth'], signal?: AbortSignal): BackendApi {
  const checkAbort = (): void => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  };
  return {
    async getApplicationMetadata() {
      await mockDelay(signal);
      checkAbort();
      return mockApplicationMetadata;
    },
    async getDashboardCounts(request) {
      await mockDelay(signal);
      checkAbort();
      const counts = countMockDashboard(mockDashboardCalls, Date.now(), request.scheduled);
      checkAbort();
      return { counts };
    },
    async queryDashboard(request) {
      await mockDelay(signal);
      checkAbort();
      const result = queryMockDashboard(mockDashboardCalls, request, Date.now());
      checkAbort();
      return result;
    },
  };
}
