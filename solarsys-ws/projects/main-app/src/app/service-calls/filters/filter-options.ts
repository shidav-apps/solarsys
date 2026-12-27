import type { Api, Model } from '@common-model';
import type { CheckboxListOption } from '../../../lib/checkbox-list';
import { summarizeValues } from '../dashboard-helpers';
import type { DashboardDateSelection, DashboardDateSelections } from '../store/dashboard.slice';

export type FilterId = 'priority' | 'sla' | 'site' | 'region' | 'customer' | 'type' | 'technician' | 'billable' | 'scheduled' | 'opened' | 'text';

export interface FilterView {
  readonly id: FilterId;
  readonly label: string;
  readonly options: readonly CheckboxListOption[];
  readonly selected: readonly string[];
  readonly searchable: boolean;
  readonly summary: string;
  readonly active: boolean;
}

export const priorityOptions: readonly { readonly id: Model.Priority; readonly label: string }[] = [
  { id: 'critical', label: 'קריטית' }, { id: 'high', label: 'גבוהה' },
  { id: 'medium', label: 'בינונית' }, { id: 'low', label: 'נמוכה' },
];
export const slaOptions: readonly { readonly id: Model.SlaFilter; readonly label: string }[] = [
  { id: 'hasTarget', label: 'קיים יעד' }, { id: 'noSla', label: 'ללא SLA' },
  { id: 'pastTarget', label: 'חריגה מהיעד' }, { id: 'atRisk', label: 'בסיכון' },
];
const collator = new Intl.Collator('he', { sensitivity: 'base', numeric: true });

function sortedUnique(options: readonly CheckboxListOption[]): CheckboxListOption[] {
  return [...new Map(options.map((option) => [option.id, option])).values()]
    .sort((a, b) => collator.compare(a.label, b.label) || collator.compare(a.id, b.id));
}

function dateSummary(selection: DashboardDateSelection | null): string {
  if (!selection) return '';
  const display = (value: string): string => {
    const [year, month, day] = value.split('-');
    return `${day}/${month}/${year}`;
  };
  return [selection.from, selection.to].filter(Boolean).map(display).join(' – ');
}

export function buildFilters(
  filters: Model.DashboardFilters,
  dateSelections: DashboardDateSelections,
  config: Api.GetApplicationMetadataResponse,
): FilterView[] {
  const sites = config.sites;
  const definitions: readonly Omit<FilterView, 'summary' | 'active'>[] = [
    { id: 'priority', label: 'עדיפות', options: priorityOptions, selected: filters.priorities, searchable: false },
    { id: 'sla', label: 'SLA', options: slaOptions, selected: filters.sla, searchable: false },
    { id: 'site', label: 'אתר', options: sortedUnique(sites.map((site) => ({ id: site.id, label: site.name, context: `${site.code} · ${site.customer.name}` }))), selected: filters.siteIds, searchable: true },
    { id: 'region', label: 'אזור', options: sortedUnique(sites.map((site) => ({ id: site.region.id, label: site.region.name }))), selected: filters.regionIds, searchable: false },
    { id: 'customer', label: 'לקוח', options: sortedUnique(sites.map((site) => ({ id: site.customer.id, label: site.customer.name, context: site.customer.id }))), selected: filters.customerIds, searchable: true },
    { id: 'type', label: 'סוג קריאה', options: config.callTypes, selected: filters.callTypeIds, searchable: false },
    { id: 'technician', label: 'טכנאי', options: [{ id: 'unassigned', label: 'לא שויך' }, ...sortedUnique(config.technicians.map((technician) => ({ id: `technician:${technician.id}`, label: technician.label, context: technician.id })))], selected: filters.technicians.map((technician) => technician.kind === 'unassigned' ? 'unassigned' : `technician:${technician.id}`), searchable: true },
    { id: 'billable', label: 'לחיוב', options: [{ id: 'yes', label: 'לחיוב' }, { id: 'no', label: 'לא לחיוב' }], selected: filters.billable.map((value) => value ? 'yes' : 'no'), searchable: false },
    { id: 'opened', label: 'תאריך יצירה', options: [], selected: [], searchable: false },
    { id: 'scheduled', label: 'מועד מתוכנן', options: [], selected: [], searchable: false },
    { id: 'text', label: 'טקסט חופשי', options: [], selected: [], searchable: false },
  ];
  return definitions.map((definition) => {
    const labels = definition.options.filter((option) => definition.selected.includes(option.id)).map((option) => option.label);
    const summary = definition.id === 'scheduled' || definition.id === 'opened' ? dateSummary(dateSelections[definition.id])
      : definition.id === 'text' ? summarizeValues(filters.text ? [filters.text] : [])
      : summarizeValues(labels);
    return {
      ...definition,
      summary,
      active: definition.id === 'scheduled' || definition.id === 'opened' ? filters[definition.id] !== null
        : definition.id === 'text' ? filters.text !== null : definition.selected.length > 0,
    };
  });
}
