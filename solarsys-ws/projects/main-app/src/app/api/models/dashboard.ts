import type { Customer, Region } from './site';

export type CallStatus = 'awaiting' | 'scheduling' | 'handled' | 'closed' | 'reopened';
export type Priority = 'critical' | 'high' | 'medium' | 'low';
export type SlaFilter = 'hasTarget' | 'noSla' | 'pastTarget' | 'atRisk';
export type TechnicianFilter =
  | { readonly kind: 'technician'; readonly id: string }
  | { readonly kind: 'unassigned' };

export interface ReferenceOption {
  readonly id: string;
  readonly label: string;
}

export interface Diagnosis extends ReferenceOption {
  readonly callTypeId: string;
}

export interface ReferenceConfiguration {
  readonly callTypes: readonly ReferenceOption[];
  readonly diagnoses: readonly Diagnosis[];
  readonly customerReports: readonly ReferenceOption[];
  readonly quickChoices: readonly string[];
  readonly awaitingSubtypes: readonly ReferenceOption[];
  readonly technicians: readonly ReferenceOption[];
}

export interface DashboardCallRow {
  readonly id: string;
  readonly number: string;
  readonly openedAt: string;
  readonly priority: Priority;
  readonly slaTarget: string | null;
  readonly atRisk: boolean;
  readonly status: CallStatus;
  readonly awaitingSubtype: ReferenceOption | null;
  readonly site: { readonly id: string; readonly name: string; readonly code: string };
  readonly region: Region;
  readonly customer: Customer;
  readonly callType: ReferenceOption;
  readonly diagnosis: Diagnosis;
  readonly billable: boolean;
  readonly technician: ReferenceOption | null;
  readonly scheduledAt: string | null;
}

export interface DashboardFilters {
  readonly statuses: readonly CallStatus[];
  readonly priorities: readonly Priority[];
  readonly sla: readonly SlaFilter[];
  readonly siteIds: readonly string[];
  readonly regionIds: readonly string[];
  readonly customerIds: readonly string[];
  readonly callTypeIds: readonly string[];
  readonly technicians: readonly TechnicianFilter[];
  readonly billable: readonly boolean[];
  readonly scheduled: { readonly fromUtc: string | null; readonly toUtcExclusive: string | null } | null;
  readonly text: string | null;
}

export interface DashboardSort {
  readonly field: 'openedAt' | 'priority' | 'slaTarget' | 'status' | 'site' | 'callType' | 'scheduledAt';
  readonly direction: 'asc' | 'desc';
}

export interface DashboardQuery {
  readonly filters: DashboardFilters;
  readonly sort: DashboardSort;
}

export interface DashboardRequest {
  readonly query: DashboardQuery;
  readonly page: { readonly limit: number; readonly continuation: string | null };
}

export interface DashboardPage {
  readonly rows: readonly DashboardCallRow[];
  readonly total: number;
  readonly continuation: string | null;
}

export interface DashboardCounts {
  readonly total: number;
  readonly statuses: Readonly<Record<CallStatus, number>>;
  readonly active: number;
  readonly slaBreachedOrAtRisk: number;
  readonly unassigned: number;
  readonly scheduledToday: number;
  readonly handled: number;
}
