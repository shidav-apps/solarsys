import type { Model } from '@common-model';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { LibAnchoredPopup } from '../../../lib/anchored-popup';
import { LibButton } from '../../../lib/button';
import { LibCheckboxList } from '../../../lib/checkbox-list';
import { LibFilterChip } from '../../../lib/filter-chip';
import { LibTextInput } from '../../../lib/text-input';
import { MetadataStore } from '../../metadata/store/metadata.store';
import { datePresetRange, utcDateRange, type DatePreset } from '../dashboard-helpers';
import { DashboardStore } from '../store/dashboard.store';
import { buildFilters, priorityOptions, slaOptions, type FilterId, type FilterView } from './filter-options';

@Component({
  selector: 'sol-filter-bar',
  imports: [LibAnchoredPopup, LibButton, LibCheckboxList, LibFilterChip, LibTextInput],
  templateUrl: './filter-bar.component.html',
  styleUrl: './filter-bar.component.scss',
})
export class FilterBar {
  protected readonly store = inject(DashboardStore);
  private readonly metadata = inject(MetadataStore);
  private readonly firstChip = viewChild(LibFilterChip);
  protected readonly openFilter = signal<FilterId | null>(null);
  protected readonly draft = signal<readonly string[]>([]);
  protected readonly text = signal('');
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly preset = signal<DatePreset | null>(null);
  protected readonly invalidDates = computed(() => !!this.from() && !!this.to() && this.from() > this.to());
  protected readonly filters = computed(() => {
    const snapshot = this.metadata.metadata();
    return snapshot ? buildFilters(this.store.filters(), this.store.dateSelections(), snapshot) : [];
  });

  protected open(item: FilterView): void {
    if (this.openFilter() === item.id) {
      this.dismiss();
      return;
    }
    this.draft.set(item.selected);
    this.text.set(this.store.filters().text ?? '');
    const selection = item.id === 'scheduled' || item.id === 'opened' ? this.store.dateSelections()[item.id] : null;
    this.from.set(selection?.from ?? '');
    this.to.set(selection?.to ?? '');
    this.preset.set(null);
    this.openFilter.set(item.id);
  }

  protected dismiss(id?: FilterId): void {
    if (!id || this.openFilter() === id) this.openFilter.set(null);
  }

  protected setText(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.text.set(event.target.value);
  }

  protected setDate(which: 'from' | 'to', event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    (which === 'from' ? this.from : this.to).set(event.target.value);
    this.preset.set(null);
  }

  protected choosePreset(preset: DatePreset): void {
    const range = datePresetRange(preset, this.openFilter() === 'opened' ? 'opened' : 'scheduled');
    this.from.set(range.from);
    this.to.set(range.to);
    this.preset.set(preset);
  }

  protected clear(item: FilterView, chip: LibFilterChip): void {
    this.commit(item.id, [], true);
    this.dismiss();
    chip.origin().elementRef.nativeElement.focus();
  }

  protected clearAll(): void {
    this.store.clearAll();
    this.firstChip()?.origin().elementRef.nativeElement.focus();
  }

  protected apply(item: FilterView, chip: LibFilterChip): void {
    if ((item.id === 'scheduled' || item.id === 'opened') && this.invalidDates()) return;
    this.commit(item.id, this.draft());
    this.dismiss();
    chip.origin().elementRef.nativeElement.focus();
  }

  private commit(id: FilterId, selected: readonly string[], clear = false): void {
    const filters = this.store.filters();
    const has = (value: string): boolean => selected.includes(value);
    let updated: Model.DashboardFilters;
    switch (id) {
      case 'priority': updated = { ...filters, priorities: priorityOptions.filter((option) => has(option.id)).map((option) => option.id) }; break;
      case 'sla': updated = { ...filters, sla: slaOptions.filter((option) => has(option.id)).map((option) => option.id) }; break;
      case 'site': updated = { ...filters, siteIds: selected }; break;
      case 'region': updated = { ...filters, regionIds: selected }; break;
      case 'customer': updated = { ...filters, customerIds: selected }; break;
      case 'type': updated = { ...filters, callTypeIds: selected }; break;
      case 'technician': updated = {
        ...filters,
        technicians: selected.flatMap<Model.TechnicianFilter>((value) => value === 'unassigned'
          ? [{ kind: 'unassigned' as const }]
          : value.startsWith('technician:') ? [{ kind: 'technician' as const, id: value.slice('technician:'.length) }] : []),
      }; break;
      case 'billable': updated = { ...filters, billable: [true, false].filter((value) => has(value ? 'yes' : 'no')) }; break;
      case 'text': updated = { ...filters, text: clear ? null : this.text().trim() || null }; break;
      case 'scheduled':
      case 'opened': {
        if (clear) {
          this.store.setFilters({ ...filters, [id]: null }, { ...this.store.dateSelections(), [id]: null });
          return;
        }
        const range = { from: this.from(), to: this.to() };
        const bounds = utcDateRange(range.from, range.to);
        this.store.setFilters({ ...filters, [id]: bounds }, { ...this.store.dateSelections(), [id]: bounds ? range : null });
        return;
      }
    }
    this.store.setFilters(updated);
  }
}
