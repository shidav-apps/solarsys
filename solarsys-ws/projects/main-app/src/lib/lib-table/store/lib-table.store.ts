import { signalMethod, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { updateState, withDevtools, withGlitchTracking, withMapper } from '@ngrx-toolkit/core';
import { initialLibTableSlice, LibTableSlice } from './lib-table.slice';
import { computed, TemplateRef } from '@angular/core';
import { buildLibTableVm } from './lib-table.vm-builder';
import { getCoreState } from './lib-table.helpers';
import { LibTableDataType } from '../models/lib-table-values.model';
import { SortDetails } from '../models/sort.model';
import { CellTemplateContext, HeaderTemplateContext } from '../models/template-context.model';
import {
  toggleSelection,
  toggleSort,
  updateCellTemplate,
  updateHeaderTemplate,
} from './lib-table.updaters';

export const LibTableStore = signalStore(
  withState(initialLibTableSlice),
  withDevtools('LibTable', withGlitchTracking(), withMapper<LibTableSlice>(({
    data, columns, trackBy, defaultCellTemplate, defaultHeaderTemplate, cellTemplates, headerTemplates, ...state
  }) => ({
    ...state,
    data: { count: data.length },
    columns: columns.map(({ id, header, width, value }) => ({ id, header, width, sortable: !!value })),
    trackBy: !!trackBy,
    defaultCellTemplate: !!defaultCellTemplate,
    defaultHeaderTemplate: !!defaultHeaderTemplate,
    cellTemplates: Object.keys(cellTemplates),
    headerTemplates: Object.keys(headerTemplates),
  }))),
  withComputed((store) => ({
    vm: computed(() => buildLibTableVm(getCoreState(store))),
  })),
  withMethods((store) => ({
    setData: signalMethod<LibTableSlice['data']>((data) =>
      updateState(store, 'dataChanged', { data }),
    ),
    setColumns: signalMethod<LibTableSlice['columns']>((columns) =>
      updateState(store, 'columnsChanged', { columns }),
    ),
    setTrackBy: signalMethod<LibTableSlice['trackBy']>((trackBy) =>
      updateState(store, 'trackByChanged', { trackBy }),
    ),
    setDefaultCellTemplate: signalMethod<LibTableSlice['defaultCellTemplate']>(
      (defaultCellTemplate) =>
        updateState(store, 'defaultCellTemplateChanged', { defaultCellTemplate }),
    ),
    setDefaultHeaderTemplate: signalMethod<LibTableSlice['defaultHeaderTemplate']>(
      (defaultHeaderTemplate) =>
        updateState(store, 'defaultHeaderTemplateChanged', { defaultHeaderTemplate }),
    ),
    setSelectedItemId: signalMethod<LibTableSlice['selectedItemId']>((selectedItemId) =>
      updateState(store, 'selectedItemChanged', { selectedItemId }),
    ),
    setSelectionMode: signalMethod<LibTableSlice['selectionMode']>((selectionMode) =>
      updateState(store, 'selectionModeChanged', { selectionMode }),
    ),
    setSortable: signalMethod<LibTableSlice['sortable']>((sortable) =>
      updateState(store, 'sortableChanged', { sortable }),
    ),
    setSortMode: signalMethod<LibTableSlice['sortMode']>((sortMode) =>
      updateState(store, 'sortModeChanged', { sortMode }),
    ),
    setSort: signalMethod((sort: SortDetails) =>
      updateState(store, 'sortChanged', { sortColumn: sort.column, sortDirection: sort.direction }),
    ),

    setHeaderTemplate: signalMethod(
      (prms: { columnId: string; value: TemplateRef<HeaderTemplateContext> | null }) => {
        updateState(
          store,
          'headerTemplateChanged',
          updateHeaderTemplate(prms.columnId, prms.value),
        );
      },
    ),
    setCellTemplate: signalMethod(
      (prms: { columnId: string; value: TemplateRef<CellTemplateContext> | null }) => {
        updateState(store, 'cellTemplateChanged', updateCellTemplate(prms.columnId, prms.value));
      },
    ),
    toggleSort: signalMethod((columnId: string) =>
      updateState(store, 'sortToggled', toggleSort(columnId)),
    ),
    clearSort: signalMethod(() =>
      updateState(store, 'sortCleared', { sortColumn: '', sortDirection: 'asc' }),
    ),
    toggleSelection: signalMethod((key: LibTableDataType) =>
      updateState(store, 'selectionToggled', toggleSelection(key)),
    ),
    clearSelected: signalMethod(() =>
      updateState(store, 'selectionCleared', { selectedItemId: null }),
    ),
  })),
);
