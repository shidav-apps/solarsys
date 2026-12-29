import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { LibTextInput } from '../text-input';

export interface CheckboxListOption {
  readonly id: string;
  readonly label: string;
  readonly context?: string;
}

@Component({
  selector: 'lib-checkbox-list',
  imports: [LibTextInput],
  templateUrl: './checkbox-list.component.html',
  styleUrl: './checkbox-list.component.scss',
  host: { '[class.searchable]': 'searchable()' },
})
export class LibCheckboxList {
  readonly options = input.required<readonly CheckboxListOption[]>();
  readonly selected = input.required<readonly string[]>();
  readonly searchable = input(false);
  readonly searchLabel = input('Search options');
  readonly removeLabel = input('Remove');
  readonly selectionPlaceholder = input('Selected options appear here');
  readonly selectionChange = output<readonly string[]>();
  private readonly searchInput = viewChild<LibTextInput, ElementRef<HTMLInputElement>>('searchInput', { read: ElementRef });
  protected readonly search = signal('');
  protected readonly selectedOptions = computed(() =>
    this.options().filter((option) => this.selected().includes(option.id)),
  );
  protected readonly visible = computed(() => {
    const term = this.search().trim().toLocaleLowerCase();
    const selected = this.selected();
    return this.options().filter((option) =>
      selected.includes(option.id) || !term ||
      `${option.label} ${option.context ?? ''}`.toLocaleLowerCase().includes(term),
    );
  });

  protected changeSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.search.set(event.target.value);
  }

  protected toggle(id: string, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    const selected = this.selected();
    this.selectionChange.emit(event.target.checked ? [...selected, id] : selected.filter((item) => item !== id));
  }

  protected remove(id: string): void {
    this.selectionChange.emit(this.selected().filter((selected) => selected !== id));
    this.searchInput()?.nativeElement.focus();
  }
}
