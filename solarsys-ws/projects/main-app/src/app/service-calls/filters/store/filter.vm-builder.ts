import type { Api, Model } from '@common-model';
import type { CheckboxListOption } from '../../../../lib/checkbox-list';
import { summarizeValues } from '../../dashboard-helpers';
import type { DashboardDateSelection, DashboardDateSelections } from '../../store/dashboard.slice';
import type { FilterOptions, FilterView } from './filter.vm';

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

export function buildFilterOptions(config: Api.GetApplicationMetadataResponse | null): FilterOptions | null {
  if (!config) return null;
  const sites = config.sites;
  return {
    priority: priorityOptions,
    sla: slaOptions,
    site: sortedUnique(sites.map((site) => ({ id: site.id, label: site.name, context: `${site.code} · ${site.customer.name}` }))),
    region: sortedUnique(sites.map((site) => ({ id: site.region.id, label: site.region.name }))),
    customer: sortedUnique(sites.map((site) => ({ id: site.customer.id, label: site.customer.name, context: site.customer.id }))),
    type: config.callTypes,
    technician: [{ id: 'unassigned', label: 'לא שויך' }, ...sortedUnique(config.technicians.map((technician) => ({ id: `technician:${technician.id}`, label: technician.label, context: technician.id })))],
    billable: [{ id: 'yes', label: 'לחיוב' }, { id: 'no', label: 'לא לחיוב' }],
    opened: [], scheduled: [], text: [],
  };
}

export function buildFilters(
  filters: Model.DashboardFilters,
  dateSelections: DashboardDateSelections,
  options: FilterOptions | null,
): FilterView[] {
  if (!options) return [];
  const definitions: readonly Omit<FilterView, 'summary' | 'active' | 'popupWidth'>[] = [
    { id: 'priority', label: 'עדיפות', options: options.priority, selected: filters.priorities, searchable: false },
    { id: 'sla', label: 'SLA', options: options.sla, selected: filters.sla, searchable: false },
    { id: 'site', label: 'אתר', options: options.site, selected: filters.siteIds, searchable: true },
    { id: 'region', label: 'אזור', options: options.region, selected: filters.regionIds, searchable: false },
    { id: 'customer', label: 'לקוח', options: options.customer, selected: filters.customerIds, searchable: true },
    { id: 'type', label: 'סוג קריאה', options: options.type, selected: filters.callTypeIds, searchable: false },
    { id: 'technician', label: 'טכנאי', options: options.technician, selected: filters.technicians.map((technician) => technician.kind === 'unassigned' ? 'unassigned' : `technician:${technician.id}`), searchable: true },
    { id: 'billable', label: 'לחיוב', options: options.billable, selected: filters.billable.map((value) => value ? 'yes' : 'no'), searchable: false },
    { id: 'opened', label: 'תאריך יצירה', options: options.opened, selected: [], searchable: false },
    { id: 'scheduled', label: 'מועד מתוכנן', options: options.scheduled, selected: [], searchable: false },
    { id: 'text', label: 'טקסט חופשי', options: options.text, selected: [], searchable: false },
  ];
  return definitions.map((definition) => {
    const labels = definition.options.filter((option) => definition.selected.includes(option.id)).map((option) => option.label);
    const summary = definition.id === 'scheduled' || definition.id === 'opened' ? dateSummary(dateSelections[definition.id])
      : definition.id === 'text' ? summarizeValues(filters.text ? [filters.text] : [])
      : summarizeValues(labels);
    return {
      ...definition,
      popupWidth: definition.id === 'scheduled' || definition.id === 'opened' ? 510 : definition.searchable ? 450 : 350,
      summary,
      active: definition.id === 'scheduled' || definition.id === 'opened' ? filters[definition.id] !== null
        : definition.id === 'text' ? filters.text !== null : definition.selected.length > 0,
    };
  });
}
