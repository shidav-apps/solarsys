import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { LibTableComponent } from './lib-table.component';
import { LibTableModule } from './lib-table.module';
import { LibTableColumnDefinition } from './models/column-defition.model';
import { SortDetails } from './models/sort.model';

interface Item {
  id: string;
  value: number;
}

const columns: LibTableColumnDefinition<Item>[] = [
  { id: 'value', header: 'Value', value: (item) => item.value },
];
const data: Item[] = [
  { id: 'b', value: 2 },
  { id: 'a', value: 1 },
];

describe('LibTableComponent sorting', () => {
  async function createTable() {
    await TestBed.configureTestingModule({ imports: [LibTableModule] }).compileComponents();
    const fixture = TestBed.createComponent(LibTableComponent);
    fixture.componentRef.setInput('data', data);
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('trackBy', (item: Item) => item.id);
    fixture.componentRef.setInput('sortable', true);
    fixture.detectChanges();
    return fixture;
  }

  it('sorts locally by default and emits the sort selected in the header', async () => {
    const fixture = await createTable();
    const changes: SortDetails[] = [];
    fixture.componentInstance.sort.subscribe((sort) => changes.push(sort));

    fixture.nativeElement.querySelector('lib-header-row .sortable').click();
    fixture.detectChanges();

    expect(changes).toEqual([{ column: 'value', direction: 'asc' }]);
    expect(fixture.componentInstance.store.vm().rows.map((row) => row.key)).toEqual(['a', 'b']);

    fixture.nativeElement.querySelector('lib-header-row .sortable').click();
    fixture.detectChanges();
    expect(changes[1]).toEqual({ column: 'value', direction: 'desc' });
    expect(fixture.componentInstance.store.vm().rows.map((row) => row.key)).toEqual(['b', 'a']);
  });

  it('synchronizes store updates immediately without echoing parent inputs', async () => {
    const fixture = await createTable();
    const changes = vi.fn();
    fixture.componentInstance.sort.subscribe(changes);

    fixture.componentRef.setInput('sort', { column: 'value', direction: 'desc' });
    fixture.detectChanges();
    expect(fixture.componentInstance.store.sortDirection()).toBe('desc');
    expect(changes).not.toHaveBeenCalled();

    fixture.componentRef.setInput('sort', { column: 'value', direction: 'desc' });
    fixture.detectChanges();
    expect(changes).not.toHaveBeenCalled();

    fixture.componentInstance.store.toggleSort('value');
    fixture.componentInstance.store.toggleSort('value');
    expect(changes.mock.calls.map(([sort]) => sort)).toEqual([
      { column: 'value', direction: 'asc' },
      { column: 'value', direction: 'desc' },
    ]);

    fixture.detectChanges();
    expect(changes).toHaveBeenCalledTimes(2);
  });

  it('preserves an initial parent sort and unrelated store updates', async () => {
    await TestBed.configureTestingModule({ imports: [LibTableModule] }).compileComponents();
    const fixture = TestBed.createComponent(LibTableComponent);
    const changes = vi.fn();
    fixture.componentInstance.sort.subscribe(changes);
    fixture.componentRef.setInput('sort', { column: 'value', direction: 'desc' });
    fixture.componentRef.setInput('data', data);
    fixture.detectChanges();

    expect(fixture.componentInstance.store.sortDirection()).toBe('desc');
    expect(changes).not.toHaveBeenCalled();

    fixture.componentRef.setInput('sort', { column: 'value', direction: 'asc' });
    fixture.componentInstance.store.setSelectedItemId('a');
    fixture.detectChanges();
    expect(fixture.componentInstance.store.sortDirection()).toBe('asc');
    expect(changes).not.toHaveBeenCalled();
  });

  it('keeps supplied order in external mode and responds to parent sort and mode changes', async () => {
    const fixture = await createTable();
    const changes = vi.fn();
    fixture.componentInstance.sort.subscribe(changes);
    fixture.componentRef.setInput('sortMode', 'external');
    fixture.componentRef.setInput('sort', { column: 'value', direction: 'asc' });
    fixture.detectChanges();

    expect(changes).not.toHaveBeenCalled();
    expect(fixture.componentInstance.store.vm().columns[0].sortDirection).toBe('asc');
    expect(fixture.componentInstance.store.vm().rows.map((row) => row.key)).toEqual(['b', 'a']);

    fixture.nativeElement.querySelector('lib-header-row .sortable').click();
    fixture.detectChanges();
    expect(changes).toHaveBeenLastCalledWith({ column: 'value', direction: 'desc' });

    fixture.componentRef.setInput('data', [...data].reverse());
    fixture.detectChanges();
    expect(fixture.componentInstance.store.vm().rows.map((row) => row.key)).toEqual(['a', 'b']);

    fixture.componentRef.setInput('sortMode', 'internal');
    fixture.detectChanges();
    expect(fixture.componentInstance.store.vm().rows.map((row) => row.key)).toEqual(['b', 'a']);

    fixture.componentRef.setInput('sort', { column: 'value', direction: '' });
    fixture.detectChanges();
    expect(fixture.componentInstance.store.vm().rows.map((row) => row.key)).toEqual(['a', 'b']);
  });

  it('shows a pending state without displaying stale rows and restores them afterwards', async () => {
    const fixture = await createTable();
    fixture.componentRef.setInput('pending', true);
    fixture.detectChanges();

    const checkViewportSize = vi.spyOn(fixture.componentInstance.virtualViewport(), 'checkViewportSize');
    const host: HTMLElement = fixture.nativeElement;
    const viewport = host.querySelector<HTMLElement>('cdk-virtual-scroll-viewport');
    expect(host.getAttribute('aria-busy')).toBe('true');
    expect(host.querySelector('[role="status"]')).not.toBeNull();
    expect(viewport?.style.display).toBe('none');

    fixture.componentRef.setInput('pending', false);
    fixture.detectChanges();
    expect(host.getAttribute('aria-busy')).toBe('false');
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(viewport?.style.display).toBe('');
    expect(checkViewportSize).toHaveBeenCalled();
  });
});
