import type { DashboardCallRow, DashboardCounts, DashboardSort, Priority } from '../../api/models/dashboard';
import { statuses } from '../dashboard-helpers';
import type { DashboardGridVm, GridRow } from './dashboard.vm';

const fieldToColumn: Readonly<Record<DashboardSort['field'], string>> = {
  openedAt: 'call', priority: 'priority', slaTarget: 'sla', status: 'status',
  site: 'site', callType: 'type', scheduledAt: 'scheduled',
};

export function buildDashboardGridVm(
  rows: GridRow[],
  sort: DashboardSort,
  counts: DashboardCounts | null,
  total: number,
  loading: boolean,
  error: boolean,
): DashboardGridVm {
  const noCalls = counts?.total === 0;
  const noMatches = counts !== null && !noCalls && total === 0;
  return {
    rows,
    sort: { column: fieldToColumn[sort.field], direction: sort.direction },
    noCalls,
    noMatches,
    showMessage: loading || error || noCalls || noMatches,
  };
}

const priorityLabels: Record<Priority, string> = {
  critical: 'קריטית', high: 'גבוהה', medium: 'בינונית', low: 'נמוכה',
};

function formatTime(value: string): string {
  const date = new Date(value);
  const part = (number: number): string => String(number).padStart(2, '0');
  return `${part(date.getDate())}/${part(date.getMonth() + 1)} ${part(date.getHours())}:${part(date.getMinutes())}`;
}

function formatSla(target: string | null, atRisk: boolean, now: number): Pick<GridRow, 'sla' | 'slaTone'> {
  if (target === null) return { sla: 'ללא SLA', slaTone: 'neutral' };
  const difference = Date.parse(target) - now;
  const minutes = Math.ceil(Math.abs(difference) / 60000);
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  const duration = hours ? `${hours} ש׳ ${remainder} ד׳` : `${remainder} ד׳`;
  return {
    sla: difference < 0 ? `באיחור ${duration}` : `נותרו ${duration}`,
    slaTone: difference < 0 ? 'danger' : atRisk ? 'warning' : 'success',
  };
}

export function buildGridRow(call: DashboardCallRow, now: number): GridRow {
  return {
    id: call.id,
    number: call.number,
    opened: formatTime(call.openedAt),
    priority: call.priority,
    priorityLabel: priorityLabels[call.priority],
    ...formatSla(call.slaTarget, call.atRisk, now),
    status: call.awaitingSubtype?.label ?? statuses.find((status) => status.id === call.status)?.label ?? call.status,
    statusKind: call.status,
    site: call.site.name,
    siteDetail: `${call.site.code} · ${call.region.name}`,
    customer: call.customer.name,
    callType: call.callType.label,
    diagnosis: call.diagnosis.label,
    billable: call.billable,
    technician: call.technician?.label ?? 'לא שויך',
    technicianUnassigned: call.technician === null,
    scheduled: call.scheduledAt ? formatTime(call.scheduledAt) : '—',
  };
}
