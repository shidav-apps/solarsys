import {
  Component,
  TemplateRef,
  TrackByFunction,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import {
  LibTableKeyType,
  LibTableDataType,
} from './models/lib-table-values.model';
import { LibTableColumnDefinition } from './models/column-defition.model';
import { TrackBySelector } from './models/selectors.model';
import {
  CellTemplateContext,
  HeaderTemplateContext,
} from './models/template-context.model';
import { RowVm } from './view-models/row.vm';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { LibTableStore } from './store/lib-table.store';
import { LibTableSelectionMode } from './store/lib-table.slice';
import { SortDetails, SortMode } from './models/sort.model';
import { areSortDetailsEqual } from './helpers/compare-helpers';
import { watchState } from '@ngrx/signals';

@Component({
  standalone: false,
  selector: 'lib-table',
  templateUrl: './lib-table.component.html',
  styleUrl: './lib-table.component.scss',
  providers: [LibTableStore],
  host: {
    role: 'table',
    '[style.--row-height.px]': 'rowHeight()',
    '[attr.aria-busy]': 'pending()',
  },
})
export class LibTableComponent {
  readonly store = inject(LibTableStore);

  readonly trackByRowKey: TrackByFunction<RowVm> = (_, row) => row.key;

  readonly rowHeight = input(40);
  readonly data = input<LibTableDataType[] | null>(null);
  readonly effectiveData = computed(() => this.data() ?? []);

  readonly columns = input<LibTableColumnDefinition<any>[]>([]);
  readonly trackBy = input<TrackBySelector<any>>((t) => t);
  readonly selected = model<LibTableKeyType | null>(null);
  readonly selectionMode = input<LibTableSelectionMode>('none');
  readonly sortable = input<boolean>(false);
  readonly sort = model<SortDetails>({ column: '', direction: '' });
  readonly sortMode = input<SortMode>('internal');
  readonly pending = input(false);

  readonly defaultCellTemplate = viewChild.required<
    unknown,
    TemplateRef<CellTemplateContext>
  >('defaultCellTemplate', { read: TemplateRef });

  readonly defaultHeaderTemplate = viewChild.required<
    unknown,
    TemplateRef<HeaderTemplateContext>
  >('defaultHeaderTemplate', { read: TemplateRef });

  readonly virtualViewport = viewChild.required(CdkVirtualScrollViewport);

  constructor() {
    this.store.setData(this.effectiveData);
    this.store.setColumns(this.columns);
    this.store.setTrackBy(this.trackBy);
    this.store.setSelectedItemId(this.selected);
    this.store.setSelectionMode(this.selectionMode);
    this.store.setSortable(this.sortable);
    this.store.setSort(this.sort);
    this.store.setSortMode(this.sortMode);
    this.store.setDefaultCellTemplate(this.defaultCellTemplate);
    this.store.setDefaultHeaderTemplate(this.defaultHeaderTemplate);

    let previousSort: SortDetails = {
      column: this.store.sortColumn(),
      direction: this.store.sortDirection(),
    };
    watchState(this.store, ({ sortColumn, sortDirection }) => {
      const currentSort: SortDetails = { column: sortColumn, direction: sortDirection };
      if (!areSortDetailsEqual(previousSort, currentSort)) {
        previousSort = currentSort;
        if (!areSortDetailsEqual(this.sort(), currentSort)) {
          this.sort.set(currentSort);
        }
      }
    });

    effect(() => {
      this.selected.set(this.store.selectedItemId());
    });

    afterRenderEffect(() => {
      if (!this.pending()) {
        this.virtualViewport().checkViewportSize();
      }
    });

    afterNextRender(async () => {
      for (let index = 0; index < 5; index++) {
        await new Promise((res) => setTimeout(res, index * 200 + 100));
        this.virtualViewport().checkViewportSize();
      }
    });
  }

  toggleSelection(key: LibTableKeyType) {
    this.store.toggleSelection(key);
  }

  onViewportKeydown(event: KeyboardEvent): void {
    const viewport = this.virtualViewport().elementRef.nativeElement;
    if (event.target !== viewport) return;
    let offset: number;
    switch (event.key) {
      case 'ArrowDown': offset = viewport.scrollTop + this.rowHeight(); break;
      case 'ArrowUp': offset = viewport.scrollTop - this.rowHeight(); break;
      case 'PageDown': offset = viewport.scrollTop + viewport.clientHeight; break;
      case 'PageUp': offset = viewport.scrollTop - viewport.clientHeight; break;
      case 'Home': offset = 0; break;
      case 'End': offset = viewport.scrollHeight; break;
      default: return;
    }
    event.preventDefault();
    viewport.scrollTop = offset;
  }
}
