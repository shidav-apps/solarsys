import { computed, inject, linkedSignal } from '@angular/core';
import { signalStore, withComputed, withMethods, withProps, withState } from '@ngrx/signals';
import { updateState, withDevtools, withMapper } from '@ngrx-toolkit/core';
import { MetadataStore } from '../../../metadata/store/metadata.store';
import { datePresetRange, type DatePreset } from '../../dashboard-helpers';
import { DashboardStore } from '../../store/dashboard.store';
import { draftDate, draftText, hasInvalidDates } from './filter.computed';
import { applyDraft, createDraft, emptyDraft, sameDateSelections, sameFilters } from './filter.helpers';
import { initialFilterSlice, type FilterId, type FilterSlice } from './filter.slice';
import { dateChanged, editingDismissed, editingToggled, presetChanged, selectionChanged, textChanged } from './filter.updaters';
import { buildFilterOptions, buildFilters } from './filter.vm-builder';
import type { FilterView } from './filter.vm';

export const FilterStore = signalStore(
  withState(initialFilterSlice),
  withDevtools('Filter', withMapper<FilterSlice>(({ editing }) => ({
    editing: editing ? { id: editing.id, kind: editing.kind } : null,
  }))),
  withProps(() => ({
    _dashboard: inject(DashboardStore),
    _metadata: inject(MetadataStore),
  })),
  withComputed((store) => ({
    _options: computed(() => buildFilterOptions(store._metadata.metadata())),
    invalidDates: computed(() => hasInvalidDates(store.editing())),
    hasActiveFilters: computed(() => store._dashboard.hasActiveFilters()),
  })),
  withComputed((store) => ({
    filters: computed(() => buildFilters(store._dashboard.filters(), store._dashboard.dateSelections(), store._options())),
  })),
  withMethods((store) => {
    function commit(draft: NonNullable<FilterSlice['editing']>): void {
      const currentFilters = store._dashboard.filters();
      const currentDates = store._dashboard.dateSelections();
      const result = applyDraft(draft, currentFilters, currentDates);
      if (!sameFilters(currentFilters, result.filters) || !sameDateSelections(currentDates, result.dateSelections)) {
        store._dashboard.setFilters(result.filters, result.dateSelections);
      }
    }

    return {
      open(item: FilterView): void {
        const draft = createDraft(item, store._dashboard.filters(), store._dashboard.dateSelections());
        updateState(store, 'editingToggled', editingToggled(draft));
      },
      dismiss(id?: FilterId): void {
        updateState(store, 'editingDismissed', editingDismissed(id));
      },
      setSelection(selected: readonly string[]): void {
        updateState(store, 'selectionChanged', selectionChanged(selected));
      },
      setText(text: string): void {
        updateState(store, 'textChanged', textChanged(text));
      },
      setDate(which: 'from' | 'to', value: string): void {
        updateState(store, 'dateChanged', dateChanged(which, value));
      },
      choosePreset(preset: DatePreset): void {
        const draft = store.editing();
        if (draft?.kind !== 'date') throw new Error('No date filter is being edited');
        updateState(store, 'presetChanged', presetChanged(preset, datePresetRange(preset, draft.id)));
      },
      apply(): boolean {
        const draft = store.editing();
        if (!draft) throw new Error('No filter is being edited');
        if (store.invalidDates()) return false;
        commit(draft);
        updateState(store, 'editingDismissed', { editing: null });
        return true;
      },
      clear(id: FilterId): void {
        commit(emptyDraft(id));
        updateState(store, 'editingDismissed', { editing: null });
      },
      clearAll(): void {
        store._dashboard.clearAll();
        updateState(store, 'editingDismissed', { editing: null });
      },
    };
  }),
  withComputed((store) => ({
    text: linkedSignal(() => draftText(store.editing()), { set: (value) => store.setText(value) }),
    from: linkedSignal(() => draftDate(store.editing(), 'from'), { set: (value) => store.setDate('from', value) }),
    to: linkedSignal(() => draftDate(store.editing(), 'to'), { set: (value) => store.setDate('to', value) }),
  })),
);
