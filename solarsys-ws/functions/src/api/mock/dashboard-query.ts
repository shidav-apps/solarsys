import { HttpsError } from 'firebase-functions/v2/https';
import type { Api, Model } from '@common-model';
import { validateGetDashboardCountsRequest } from '../validation';

const collator = new Intl.Collator('he', { numeric: true, sensitivity: 'base' });
const priorities: readonly Model.Priority[] = ['critical', 'high', 'medium', 'low'];

function matches(row: Model.DashboardCallRow, filters: Model.DashboardFilters, now: number): boolean {
  const selected = <T>(values: readonly T[], value: T): boolean =>
    values.length === 0 || values.includes(value);
  const target = row.slaTarget === null ? null : Date.parse(row.slaTarget);
  const slaMatches = filters.sla.length === 0 || filters.sla.some((value) => {
    switch (value) {
      case 'hasTarget': return target !== null;
      case 'noSla': return target === null;
      case 'pastTarget': return target !== null && target < now;
      case 'atRisk': return row.atRisk;
    }
  });
  const technicianMatches = filters.technicians.length === 0 || filters.technicians.some((value) =>
    value.kind === 'unassigned' ? row.technician === null : row.technician?.id === value.id,
  );
  const dateMatches = (value: string | null, range: Model.DashboardFilters['scheduled']): boolean => {
    if (range === null || (range.fromUtc === null && range.toUtcExclusive === null)) return true;
    if (value === null) return false;
    const time = Date.parse(value);
    return (range.fromUtc === null || time >= Date.parse(range.fromUtc)) &&
      (range.toUtcExclusive === null || time < Date.parse(range.toUtcExclusive));
  };
  // Mock-only literal matching; the production backend defines searchable fields.
  const text = filters.text?.trim().toLocaleLowerCase('he');
  const textMatches = !text || [
    row.number, row.site.name, row.site.code, row.region.name, row.customer.name,
    row.callType.label, row.diagnosis.label, row.technician?.label ?? '',
  ].some((value) => value.toLocaleLowerCase('he').includes(text));
  return selected(filters.statuses, row.status) &&
    selected(filters.priorities, row.priority) && slaMatches &&
    selected(filters.siteIds, row.site.id) && selected(filters.regionIds, row.region.id) &&
    selected(filters.customerIds, row.customer.id) && selected(filters.callTypeIds, row.callType.id) &&
    technicianMatches && selected(filters.billable, row.billable) &&
    dateMatches(row.scheduledAt, filters.scheduled) && dateMatches(row.openedAt, filters.opened) && textMatches;
}

function sortValue(row: Model.DashboardCallRow, field: Model.DashboardQuery['sort']['field']): string | number | null {
  switch (field) {
    case 'openedAt': return row.openedAt;
    case 'priority': return priorities.indexOf(row.priority);
    case 'slaTarget': return row.slaTarget;
    case 'status': return row.status;
    case 'site': return row.site.name;
    case 'callType': return row.callType.label;
    case 'scheduledAt': return row.scheduledAt;
  }
}

function compareRows(a: Model.DashboardCallRow, b: Model.DashboardCallRow, query: Model.DashboardQuery): number {
  const left = sortValue(a, query.sort.field);
  const right = sortValue(b, query.sort.field);
  if (left === null && right !== null) return 1;
  if (left !== null && right === null) return -1;
  const comparison = left === null || right === null ? 0
    : typeof left === 'number' && typeof right === 'number' ? left - right
    : collator.compare(String(left), String(right));
  return comparison * (query.sort.direction === 'asc' ? 1 : -1) || collator.compare(b.number, a.number);
}

interface Continuation {
  readonly query: string;
  readonly offset: number;
  readonly asOf: number;
}

function readContinuation(token: string | null, query: string, now: number): Continuation {
  if (token === null) return { query, offset: 0, asOf: now };
  let value: unknown;
  try {
    value = JSON.parse(decodeURIComponent(token));
  } catch {
    throw new HttpsError('invalid-argument', 'Invalid dashboard continuation');
  }
  if (typeof value !== 'object' || value === null || !('query' in value) || !('offset' in value) || !('asOf' in value) ||
      value.query !== query || typeof value.offset !== 'number' ||
      !Number.isSafeInteger(value.offset) || value.offset < 1 ||
      typeof value.asOf !== 'number' || !Number.isSafeInteger(value.asOf) ||
      value.asOf < 0 || value.asOf > 8640000000000000) {
    throw new HttpsError('invalid-argument', 'Invalid dashboard continuation');
  }
  return { query, offset: value.offset, asOf: value.asOf };
}

export function queryMockDashboard(
  calls: readonly Model.DashboardCallRow[], request: Api.QueryDashboardRequest, now: number,
): Api.QueryDashboardResponse {
  const { query, page } = request;
  if (!Number.isInteger(page.limit) || page.limit < 1 || page.limit > 1000) {
    throw new HttpsError('invalid-argument', 'Dashboard page limit must be between 1 and 1000');
  }
  for (const range of [query.filters.scheduled, query.filters.opened]) {
    if (range !== null && (
      (range.fromUtc !== null && !Number.isFinite(Date.parse(range.fromUtc))) ||
      (range.toUtcExclusive !== null && !Number.isFinite(Date.parse(range.toUtcExclusive))) ||
      (range.fromUtc !== null && range.toUtcExclusive !== null &&
        Date.parse(range.fromUtc) >= Date.parse(range.toUtcExclusive))
    )) {
      throw new HttpsError('invalid-argument', 'Invalid dashboard date range');
    }
  }
  const key = JSON.stringify(query);
  const { offset, asOf } = readContinuation(page.continuation, key, now);
  const matchesForQuery = calls.filter((row) => matches(row, query.filters, asOf));
  matchesForQuery.sort((a, b) => compareRows(a, b, query));
  if (offset > matchesForQuery.length) throw new HttpsError('invalid-argument', 'Invalid dashboard continuation');
  const rows = matchesForQuery.slice(offset, offset + page.limit);
  const next = offset + rows.length;
  const continuation: Continuation = { query: key, offset: next, asOf };
  return {
    rows,
    total: matchesForQuery.length,
    continuation: next < matchesForQuery.length ? encodeURIComponent(JSON.stringify(continuation)) : null,
  };
}

export function countMockDashboard(
  calls: readonly Model.DashboardCallRow[], now: number, scheduled: { readonly fromUtc: string; readonly toUtcExclusive: string },
): Model.DashboardCounts {
  const statuses = { awaiting: 0, scheduling: 0, handled: 0, closed: 0, reopened: 0 };
  let active = 0;
  let slaBreachedOrAtRisk = 0;
  let unassigned = 0;
  let scheduledToday = 0;
  const bounds = validateGetDashboardCountsRequest({ scheduled }).scheduled;
  const start = Date.parse(bounds.fromUtc);
  const end = Date.parse(bounds.toUtcExclusive);
  for (const row of calls) {
    statuses[row.status]++;
    if (row.status === 'awaiting' || row.status === 'scheduling' || row.status === 'handled') active++;
    if (row.status === 'awaiting' || row.status === 'scheduling') {
      if ((row.slaTarget !== null && Date.parse(row.slaTarget) < now) || row.atRisk) slaBreachedOrAtRisk++;
      if (row.technician === null) unassigned++;
    }
    if (row.status === 'scheduling' && row.scheduledAt !== null) {
      const scheduled = Date.parse(row.scheduledAt);
      if (scheduled >= start && scheduled < end) scheduledToday++;
    }
  }
  return { total: calls.length, statuses, active, slaBreachedOrAtRisk, unassigned, scheduledToday, handled: statuses.handled };
}
