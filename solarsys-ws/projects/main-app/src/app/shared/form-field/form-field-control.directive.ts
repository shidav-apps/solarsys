import { computed, Directive, inject } from '@angular/core';
import { FORM_FIELD } from '@angular/forms/signals';

@Directive({
  selector: '[formField]',
  host: {
    class: 'form-control',
    '[attr.aria-invalid]': 'invalid()',
    '[attr.aria-description]': 'error()',
  },
})
export class FormFieldControl {
  private readonly field = inject(FORM_FIELD);

  readonly state = computed(() => this.field.state());
  readonly invalid = computed(() => this.state().touched() && this.state().invalid());
  readonly error = computed(() => this.invalid() ? this.field.state().errors()[0]?.message : undefined);
}
