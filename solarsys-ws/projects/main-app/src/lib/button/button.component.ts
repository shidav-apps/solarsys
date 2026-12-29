import { Component, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'icon';

@Component({
  selector: 'button[libButton]',
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss',
  host: {
    '[attr.data-variant]': 'variant()',
  },
})
export class LibButton {
  readonly variant = input<ButtonVariant>('secondary');
}
