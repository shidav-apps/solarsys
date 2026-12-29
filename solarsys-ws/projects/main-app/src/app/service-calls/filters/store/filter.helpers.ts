import type { Model } from '@common-model';
import { utcDateRange } from '../../dashboard-helpers';
import type { DashboardDateSelection, DashboardDateSelections } from '../../store/dashboard.slice';
import type { FilterDraft, FilterId } from './filter.slice';
import { priorityOptions, slaOptions } from './filter.vm-builder';
import type { FilterView } from './filter.vm';

export function createDraft(
  item: FilterView,
  filters: Model.DashboardFilters,
  dateSelections: DashboardDateSelections,
): FilterDraft {
  if (item.id === 'text') return { kind: 'text', id: item.id, text: filters.text ?? '' };
  if (item.id === 'opened' || item.id === 'scheduled') {
    const selection = dateSelections[item.id];
    return { kind: 'date', id: item.id, from: selection?.from ?? '', to: selection?.to ?? '', preset: null };
  }
  return { kind: 'options', id: item.id, selected: item.selected };
}

export function emptyDraft(id: FilterId): FilterDraft {
  if (id === 'text') return { kind: 'text', id, text: '' };
  if (id === 'opened' || id === 'scheduled') return { kind: 'date', id, from: '', to: '', preset: null };
  return { kind: 'options', id, selected: [] };
}

export function applyDraft(
  draft: FilterDraft,
  filters: Model.DashboardFilters,
  dateSelections: DashboardDateSelections,
): { filters: Model.DashboardFilters; dateSelections: DashboardDateSelections } {
  if (draft.kind === 'text') {
    return { filters: { ...filters, text: draft.text.trim() || null }, dateSelections };
  }
  if (draft.kind === 'date') {
    const range = { from: draft.from, to: draft.to };
    const bounds = utcDateRange(range.from, range.to);
    return {
      filters: { ...filters, [draft.id]: bounds },
      dateSelections: { ...dateSelections, [draft.id]: bounds ? range : null },
    };
  }

  const selected = draft.selected;
  const has = (value: string): boolean => selected.includes(value);
  let updated: Model.DashboardFilters;
  switch (draft.id) {
    case 'priority': updated = { ...filters, priorities: priorityOptions.filter((option) => has(option.id)).map((option) => option.id) }; break;
    case 'sla': updated = { ...filters, sla: slaOptions.filter((option) => has(option.id)).map((option) => option.id) }; break;
    case 'site': updated = { ...filters, siteIds: selected }; break;
    case 'region': updated = { ...filters, regionIds: selected }; break;
    case 'customer': updated = { ...filters, customerIds: selected }; break;
    case 'type': updated = { ...filters, callTypeIds: selected }; break;
    case 'technician': updated = {
      ...filters,
      technicians: selected.map<Model.TechnicianFilter>((value) => {
        if (value === 'unassigned') return { kind: 'unassigned' };
        if (value.startsWith('technician:') && value.length > 'technician:'.length) {
          return { kind: 'technician', id: value.slice('technician:'.length) };
        }
        throw new Error('Invalid technician filter selection');
      }),
    }; break;
    case 'billable': updated = { ...filters, billable: [true, false].filter((value) => has(value ? 'yes' : 'no')) }; break;
  }
  return { filters: updated, dateSelections };
}

function sameValues<T>(left: readonly T[], right: readonly T[]): boolean {
  const leftSet = new Set(left);
  const rightSet = new Set(right);
  return leftSet.size === rightSet.size && [...leftSet].every((value) => rightSet.has(value));
}

function sameBounds(left: Model.DashboardFilters['opened'], right: Model.DashboardFilters['opened']): boolean {
  return left === right || (!!left && !!right &&
    left.fromUtc === right.fromUtc && left.toUtcExclusive === right.toUtcExclusive);
}

function sameDateSelection(left: DashboardDateSelection | null, right: DashboardDateSelection | null): boolean {
  return left === right || (!!left && !!right && left.from === right.from && left.to === right.to);
}

export function sameDateSelections(left: DashboardDateSelections, right: DashboardDateSelections): boolean {
  return sameDateSelection(left.opened, right.opened) && sameDateSelection(left.scheduled, right.scheduled);
}

export function sameFilters(left: Model.DashboardFilters, right: Model.DashboardFilters): boolean {
  const technicianKey = (technician: Model.TechnicianFilter): string =>
    technician.kind === 'unassigned' ? 'unassigned' : `technician:${technician.id}`;
  return sameValues(left.statuses, right.statuses) &&
    sameValues(left.priorities, right.priorities) &&
    sameValues(left.sla, right.sla) &&
    sameValues(left.siteIds, right.siteIds) &&
    sameValues(left.regionIds, right.regionIds) &&
    sameValues(left.customerIds, right.customerIds) &&
    sameValues(left.callTypeIds, right.callTypeIds) &&
    sameValues(left.technicians.map(technicianKey), right.technicians.map(technicianKey)) &&
    sameValues(left.billable, right.billable) &&
    sameBounds(left.scheduled, right.scheduled) &&
    sameBounds(left.opened, right.opened) &&
    left.text === right.text;
}
