import { Service } from '@angular/core';
import type { ApiService } from '../api.service';
import type { DashboardCounts, DashboardPage, DashboardRequest, ReferenceConfiguration } from '../models/dashboard';
import type { Site } from '../models/site';
import { mockDashboardCalls, mockReferenceConfiguration } from './dashboard-data';
import { countMockDashboard, queryMockDashboard } from './dashboard-query';
import { mockDelay } from './mock-delay';
import { mockSites } from './sites';

@Service({ autoProvided: false })
export class MockApiService implements ApiService {
  async getSites(signal?: AbortSignal): Promise<readonly Site[]> {
    await mockDelay(signal);
    return mockSites;
  }

  async getReferenceConfiguration(signal?: AbortSignal): Promise<ReferenceConfiguration> {
    await mockDelay(signal);
    return mockReferenceConfiguration;
  }

  async getDashboardCounts(signal?: AbortSignal): Promise<DashboardCounts> {
    await mockDelay(signal);
    return countMockDashboard(mockDashboardCalls, Date.now());
  }

  async queryDashboard(request: DashboardRequest, signal?: AbortSignal): Promise<DashboardPage> {
    await mockDelay(signal);
    return queryMockDashboard(mockDashboardCalls, request, Date.now());
  }
}
