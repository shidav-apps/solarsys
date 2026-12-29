import fixture from './mock-data.json';
import type { Api, Model } from '@common-model';
import { isUtcTimestamp } from '../validation';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const list = <T>(value: unknown, guard: (item: unknown) => item is T): value is T[] =>
  Array.isArray(value) && value.every(guard);
const nullable = <T>(value: unknown, guard: (item: unknown) => item is T): value is T | null =>
  value === null || guard(value);
const option = (value: unknown): value is Model.ReferenceOption =>
  isObject(value) && isString(value['id']) && isString(value['label']);
const diagnosis = (value: unknown): value is Model.Diagnosis =>
  option(value) && 'callTypeId' in value && isString(value.callTypeId);
const customer = (value: unknown): value is Model.Customer =>
  isObject(value) && isString(value['id']) && isString(value['name']);
const contact = (value: unknown): value is Model.Contact =>
  customer(value) && 'phone' in value && isString(value.phone);
const site = (value: unknown): value is Model.Site =>
  isObject(value) && isString(value['id']) && isString(value['code']) &&
  isString(value['name']) && isString(value['address']) &&
  customer(value['customer']) && customer(value['region']) && list(value['contacts'], contact);
const metadata = (value: unknown): value is Api.GetApplicationMetadataResponse =>
  isObject(value) && list(value['sites'], site) && list(value['callTypes'], option) &&
  list(value['diagnoses'], diagnosis) && list(value['customerReports'], option) &&
  list(value['quickChoices'], isString) && list(value['awaitingSubtypes'], option) &&
  list(value['technicians'], option);
const status = (value: unknown): value is Model.CallStatus =>
  value === 'awaiting' || value === 'scheduling' || value === 'handled' || value === 'closed' || value === 'reopened';
const priority = (value: unknown): value is Model.Priority =>
  value === 'critical' || value === 'high' || value === 'medium' || value === 'low';
const row = (value: unknown): value is Model.DashboardCallRow =>
  isObject(value) && isString(value['id']) && isString(value['number']) &&
  isUtcTimestamp(value['openedAt']) && priority(value['priority']) &&
  nullable(value['slaTarget'], isUtcTimestamp) && isBoolean(value['atRisk']) &&
  status(value['status']) && nullable(value['awaitingSubtype'], option) &&
  isObject(value['site']) && isString(value['site']['id']) &&
  isString(value['site']['name']) && isString(value['site']['code']) &&
  customer(value['region']) && customer(value['customer']) && option(value['callType']) &&
  diagnosis(value['diagnosis']) && isBoolean(value['billable']) &&
  nullable(value['technician'], option) && nullable(value['scheduledAt'], isUtcTimestamp);
const data: unknown = fixture;
if (!isObject(data) || !metadata(data['metadata']) || !list(data['dashboardCalls'], row)) {
  throw new Error('Invalid synthetic mock dataset');
}

export const mockApplicationMetadata = data['metadata'];
export const mockDashboardCalls = data['dashboardCalls'];
