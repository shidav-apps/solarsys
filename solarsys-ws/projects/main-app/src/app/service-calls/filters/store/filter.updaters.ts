import type { PartialStateUpdater } from '@ngrx/signals';
import type { DatePreset } from '../../dashboard-helpers';
import type { FilterDraft, FilterId, FilterSlice } from './filter.slice';

export function editingToggled(draft: FilterDraft): PartialStateUpdater<FilterSlice> {
  return (state) => ({ editing: state.editing?.id === draft.id ? null : draft });
}

export function editingDismissed(id?: FilterId): PartialStateUpdater<FilterSlice> {
  return (state) => ({ editing: !id || state.editing?.id === id ? null : state.editing });
}

export function selectionChanged(selected: readonly string[]): PartialStateUpdater<FilterSlice> {
  return (state) => {
    if (state.editing?.kind !== 'options') throw new Error('No option filter is being edited');
    return { editing: { ...state.editing, selected } };
  };
}

export function textChanged(text: string): PartialStateUpdater<FilterSlice> {
  return (state) => {
    if (state.editing?.kind !== 'text') throw new Error('No text filter is being edited');
    return { editing: { ...state.editing, text } };
  };
}

export function dateChanged(which: 'from' | 'to', value: string): PartialStateUpdater<FilterSlice> {
  return (state) => {
    if (state.editing?.kind !== 'date') throw new Error('No date filter is being edited');
    return { editing: { ...state.editing, [which]: value, preset: null } };
  };
}

export function presetChanged(preset: DatePreset, range: { readonly from: string; readonly to: string }): PartialStateUpdater<FilterSlice> {
  return (state) => {
    if (state.editing?.kind !== 'date') throw new Error('No date filter is being edited');
    return { editing: { ...state.editing, ...range, preset } };
  };
}
