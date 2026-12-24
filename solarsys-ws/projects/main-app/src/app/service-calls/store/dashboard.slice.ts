import type {
  DashboardCallRow,
  DashboardFilters,
  DashboardSort,
} from '../../api/models/dashboard';

export const emptyDashboardFilters: DashboardFilters = {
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
  text: null,
};

export interface DashboardDateSelection {
  readonly from: string;
  readonly to: string;
  readonly preset: 'today' | 'last7' | 'last30' | null;
}

export interface DashboardSlice {
  readonly identity: string | null;
  readonly currentTime: number;
  readonly sessionEpoch: number;
  readonly generation: number;
  readonly filters: DashboardFilters;
  readonly sort: DashboardSort;
  readonly dateSelection: DashboardDateSelection | null;
  readonly rows: readonly DashboardCallRow[];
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
  dateSelection: null,
  rows: [],
  total: 0,
  continuation: null,
  appendError: false,
};
