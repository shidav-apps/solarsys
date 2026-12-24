import type { SortDetails } from '../../../lib/lib-table';
import type { CallStatus, Priority } from '../../api/models/dashboard';

export interface GridRow {
  readonly id: string;
  readonly number: string;
  readonly opened: string;
  readonly priority: Priority;
  readonly priorityLabel: string;
  readonly sla: string;
  readonly slaTone: 'success' | 'warning' | 'danger' | 'neutral';
  readonly status: string;
  readonly statusKind: CallStatus;
  readonly site: string;
  readonly siteDetail: string;
  readonly customer: string;
  readonly callType: string;
  readonly diagnosis: string;
  readonly billable: boolean;
  readonly technician: string;
  readonly technicianUnassigned: boolean;
  readonly scheduled: string;
}

export interface DashboardGridVm {
  readonly rows: GridRow[];
  readonly sort: SortDetails;
  readonly noCalls: boolean;
  readonly noMatches: boolean;
  readonly showMessage: boolean;
}
