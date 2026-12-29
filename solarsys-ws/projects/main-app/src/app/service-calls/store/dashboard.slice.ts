import type { Model } from '@common-model';

export const emptyDashboardFilters: Model.DashboardFilters = {
  statuses: [],
  priorities: [],
  sla: [],
  siteIds: [],
  regionIds: [],
  customerIds: [],
  callTypeIds: [],
  technicians: [],
  billable: [],
  scheduled: null,
  opened: null,
  text: null,
};

export interface DashboardDateSelection {
  readonly from: string;
  readonly to: string;
}

export interface DashboardDateSelections {
  readonly scheduled: DashboardDateSelection | null;
  readonly opened: DashboardDateSelection | null;
}

export const emptyDateSelections: DashboardDateSelections = { scheduled: null, opened: null };

export interface DashboardSlice {
  readonly identity: string | null;
  readonly currentTime: number;
  readonly sessionEpoch: number;
  readonly generation: number;
  readonly filters: Model.DashboardFilters;
  readonly sort: Model.DashboardSort;
  readonly dateSelections: DashboardDateSelections;
  readonly rows: readonly Model.DashboardCallRow[];
  readonly total: number;
  readonly continuation: string | null;
  readonly appendError: boolean;
}

export const initialDashboardSlice: DashboardSlice = {
  identity: null,
  currentTime: Date.now(),
  sessionEpoch: 0,
  generation: 0,
  filters: emptyDashboardFilters,
  sort: { field: 'openedAt', direction: 'desc' },
  dateSelections: emptyDateSelections,
  rows: [],
  total: 0,
  continuation: null,
  appendError: false,
};
