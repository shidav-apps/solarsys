import { type BackendApiFactory } from '../api';
import { mockApplicationMetadata, mockDashboardCalls } from './mock-data';
import { countMockDashboard, queryMockDashboard } from '../dashboard-query';
import { mockDelay } from './mock-delay';

export const mockApi: BackendApiFactory = (_auth, signal) => {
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
};
