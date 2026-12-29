import type { DatePreset } from '../../dashboard-helpers';

export type FilterId = 'priority' | 'sla' | 'site' | 'region' | 'customer' | 'type' | 'technician' | 'billable' | 'scheduled' | 'opened' | 'text';
export type DateFilterId = 'scheduled' | 'opened';
export type OptionFilterId = Exclude<FilterId, DateFilterId | 'text'>;

export type FilterDraft =
  | { readonly kind: 'options'; readonly id: OptionFilterId; readonly selected: readonly string[] }
  | { readonly kind: 'text'; readonly id: 'text'; readonly text: string }
  | { readonly kind: 'date'; readonly id: DateFilterId; readonly from: string; readonly to: string; readonly preset: DatePreset | null };

export interface FilterSlice {
  readonly editing: FilterDraft | null;
}

export const initialFilterSlice: FilterSlice = { editing: null };
