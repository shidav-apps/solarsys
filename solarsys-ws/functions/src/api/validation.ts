import { HttpsError } from 'firebase-functions/v2/https';
import type { Api, Model } from '@common-model';

const statuses = ['awaiting', 'scheduling', 'handled', 'closed', 'reopened'] as const;
const priorities = ['critical', 'high', 'medium', 'low'] as const;
const slaValues = ['hasTarget', 'noSla', 'pastTarget', 'atRisk'] as const;
const sortFields = ['openedAt', 'priority', 'slaTarget', 'status', 'site', 'callType', 'scheduledAt'] as const;

function invalid(): never {
  throw new HttpsError('invalid-argument', 'Invalid request');
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function object(value: unknown): Record<string, unknown> {
  return isObject(value) ? value : invalid();
}

function string(value: unknown): string {
  return typeof value === 'string' ? value : invalid();
}

function nullableString(value: unknown): string | null {
  return value === null ? null : string(value);
}

export function isUtcTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?Z$/.test(value)) return false;
  const time = Date.parse(value);
  const precision = value[16] === ':' ? 19 : 16;
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, precision) === value.slice(0, precision);
}

function timestamp(value: unknown): string {
  return isUtcTimestamp(value) ? value : invalid();
}

function range(value: unknown): Model.UtcDateRange | null {
  if (value === null) return null;
  const input = object(value);
  const fromUtc = input['fromUtc'] === null ? null : timestamp(input['fromUtc']);
  const toUtcExclusive = input['toUtcExclusive'] === null ? null : timestamp(input['toUtcExclusive']);
  if (fromUtc !== null && toUtcExclusive !== null && Date.parse(fromUtc) >= Date.parse(toUtcExclusive)) return invalid();
  return fromUtc === null && toUtcExclusive === null ? null : { fromUtc, toUtcExclusive };
}

function array<T>(value: unknown, convert: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) return invalid();
  return value.map(convert);
}

function enumeration<T extends string>(value: unknown, choices: readonly T[]): T {
  const result = choices.find((choice) => choice === value);
  return result === undefined ? invalid() : result;
}

function technician(value: unknown): Model.TechnicianFilter {
  const input = object(value);
  if (input['kind'] === 'unassigned') return { kind: 'unassigned' };
  if (input['kind'] === 'technician') return { kind: 'technician', id: string(input['id']) };
  return invalid();
}

function boolean(value: unknown): boolean {
  return typeof value === 'boolean' ? value : invalid();
}

export function validateGetDashboardCountsRequest(value: unknown): Api.GetDashboardCountsRequest {
  const scheduled = object(object(value)['scheduled']);
  const fromUtc = timestamp(scheduled['fromUtc']);
  const toUtcExclusive = timestamp(scheduled['toUtcExclusive']);
  if (Date.parse(fromUtc) >= Date.parse(toUtcExclusive)) return invalid();
  return { scheduled: { fromUtc, toUtcExclusive } };
}

export function validateQueryDashboardRequest(value: unknown): Api.QueryDashboardRequest {
  const request = object(value);
  const query = object(request['query']);
  const filters = object(query['filters']);
  const sort = object(query['sort']);
  const page = object(request['page']);
  const limit = page['limit'];
  if (typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit < 1 || limit > 1000) return invalid();
  return {
    query: {
      filters: {
        statuses: array(filters['statuses'], (v) => enumeration(v, statuses)),
        priorities: array(filters['priorities'], (v) => enumeration(v, priorities)),
        sla: array(filters['sla'], (v) => enumeration(v, slaValues)),
        siteIds: array(filters['siteIds'], string),
        regionIds: array(filters['regionIds'], string),
        customerIds: array(filters['customerIds'], string),
        callTypeIds: array(filters['callTypeIds'], string),
        technicians: array(filters['technicians'], technician),
        billable: array(filters['billable'], boolean),
        scheduled: range(filters['scheduled']),
        opened: range(filters['opened']),
        text: nullableString(filters['text']),
      },
      sort: {
        field: enumeration(sort['field'], sortFields),
        direction: enumeration(sort['direction'], ['asc', 'desc'] as const),
      },
    },
    page: { limit, continuation: nullableString(page['continuation']) },
  };
}
