import { InjectionToken } from '@angular/core';
import type {
  DashboardCounts,
  DashboardPage,
  DashboardRequest,
  ReferenceConfiguration,
} from './models/dashboard';
import type { Site } from './models/site';

export interface ApiService {
  getSites(signal?: AbortSignal): Promise<readonly Site[]>;
  getReferenceConfiguration(signal?: AbortSignal): Promise<ReferenceConfiguration>;
  getDashboardCounts(signal?: AbortSignal): Promise<DashboardCounts>;
  /**
   * Filters and sorts the complete dataset before pagination. Values within a filter
   * are ORed, different filters are ANDed. Null SLA and scheduled dates sort last
   * in either direction; call number descending breaks ties. Continuations are
   * opaque, query-specific and must only be reused with the query that returned them.
   * Limits outside 1–1,000 and invalid continuations reject. Reads can reject on
   * failure or abort; an abort is never an empty result.
   */
  queryDashboard(request: DashboardRequest, signal?: AbortSignal): Promise<DashboardPage>;
}

export const API_SERVICE = new InjectionToken<ApiService>('ApiService');
