import { Component, inject, viewChild } from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { LibAnchoredPopup } from '../../../lib/anchored-popup';
import { LibButton } from '../../../lib/button';
import { LibCheckboxList } from '../../../lib/checkbox-list';
import { LibFilterChip } from '../../../lib/filter-chip';
import { LibTextInput } from '../../../lib/text-input';
import type { FilterId } from './store/filter.slice';
import { FilterStore } from './store/filter.store';

@Component({
  selector: 'sol-filter-bar',
  imports: [FormField, LibAnchoredPopup, LibButton, LibCheckboxList, LibFilterChip, LibTextInput],
  providers: [FilterStore],
  templateUrl: './filter-bar.component.html',
  styleUrl: './filter-bar.component.scss',
})
export class FilterBar {
  protected readonly store = inject(FilterStore);
  protected readonly textField = form(this.store.text);
  protected readonly fromField = form(this.store.from, (path) => {
    validate(path, () => this.store.invalidDates() ? { kind: 'invalidDateRange' } : null);
  });
  protected readonly toField = form(this.store.to);
  private readonly firstChip = viewChild(LibFilterChip);

  protected clear(id: FilterId, chip: LibFilterChip): void {
    this.store.clear(id);
    chip.origin().elementRef.nativeElement.focus();
  }

  protected clearAll(): void {
    this.store.clearAll();
    this.firstChip()?.origin().elementRef.nativeElement.focus();
  }

  protected apply(chip: LibFilterChip): void {
    if (this.store.apply()) chip.origin().elementRef.nativeElement.focus();
  }
}
