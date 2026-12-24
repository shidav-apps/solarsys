import type { CallStatus, DashboardFilters } from '../api/models/dashboard';
import { emptyDashboardFilters, type DashboardDateSelection } from './store/dashboard.slice';

export type DashboardPreset = 'active' | 'sla' | 'unassigned' | 'today' | 'handled';
export type DatePreset = 'today' | 'last7' | 'last30';

export const statuses: readonly { readonly id: CallStatus; readonly label: string }[] = [
  { id: 'awaiting', label: 'ממתינה' },
  { id: 'scheduling', label: 'בתיאום' },
  { id: 'handled', label: 'טופלה' },
  { id: 'closed', label: 'סגורה' },
  { id: 'reopened', label: 'נפתחה מחדש' },
];

export function localDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function datePresetRange(preset: DatePreset, now = new Date()): { from: string; to: string } {
  const days = preset === 'today' ? 0 : preset === 'last7' ? 6 : 29;
  return {
    from: localDateValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days)),
    to: localDateValue(now),
  };
}

export function utcDateRange(from: string, to: string): DashboardFilters['scheduled'] {
  const boundary = (value: string, nextDay: boolean): string | null => {
    if (!value) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      throw new RangeError('Invalid local calendar date');
    }
    if (nextDay) date.setDate(date.getDate() + 1);
    return date.toISOString();
  };
  const fromUtc = boundary(from, false);
  const toUtcExclusive = boundary(to, true);
  if (fromUtc && toUtcExclusive && fromUtc >= toUtcExclusive) {
    throw new RangeError('Invalid local date range');
  }
  return fromUtc || toUtcExclusive ? { fromUtc, toUtcExclusive } : null;
}

export function presetFilters(preset: DashboardPreset): { filters: DashboardFilters; dateSelection: DashboardDateSelection | null } {
  switch (preset) {
    case 'active':
      return { filters: { ...emptyDashboardFilters, statuses: ['awaiting', 'scheduling', 'handled'] }, dateSelection: null };
    case 'sla':
      return { filters: { ...emptyDashboardFilters, statuses: ['awaiting', 'scheduling'], sla: ['pastTarget', 'atRisk'] }, dateSelection: null };
    case 'unassigned':
      return { filters: { ...emptyDashboardFilters, statuses: ['awaiting', 'scheduling'], technicians: [{ kind: 'unassigned' }] }, dateSelection: null };
    case 'today': {
      const range = datePresetRange('today');
      return { filters: { ...emptyDashboardFilters, statuses: ['scheduling'], scheduled: utcDateRange(range.from, range.to) }, dateSelection: { ...range, preset: 'today' } };
    }
    case 'handled':
      return { filters: { ...emptyDashboardFilters, statuses: ['handled'] }, dateSelection: null };
  }
}

export function summarizeValues(values: readonly string[]): string {
  if (values.length === 0) return '';
  if (values.length === 1) return values[0].length <= 30 ? values[0] : `${values[0].slice(0, 29)}…`;
  for (let count = values.length; count >= 0; count--) {
    const remaining = values.length - count;
    const summary = [values.slice(0, count).join(', '), remaining ? `+${remaining}` : ''].filter(Boolean).join(' ');
    if (summary.length <= 30) return summary;
  }
  return '';
}
