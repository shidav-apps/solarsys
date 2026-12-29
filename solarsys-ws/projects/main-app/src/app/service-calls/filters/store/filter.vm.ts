import type { CheckboxListOption } from '../../../../lib/checkbox-list';
import type { FilterId } from './filter.slice';

export interface FilterView {
  readonly id: FilterId;
  readonly label: string;
  readonly options: readonly CheckboxListOption[];
  readonly selected: readonly string[];
  readonly searchable: boolean;
  readonly popupWidth: number;
  readonly summary: string;
  readonly active: boolean;
}

export type FilterOptions = Readonly<Record<FilterId, readonly CheckboxListOption[]>>;
