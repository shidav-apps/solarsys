import { Component, contentChild, input } from '@angular/core';
import { LibFormFieldControl } from './form-field-control.directive';

@Component({
  selector: 'lib-form-field',
  templateUrl: './form-field.component.html',
  styleUrl: './form-field.component.scss',
})
export class LibFormField {
  readonly label = input.required<string>();
  protected readonly control = contentChild.required(LibFormFieldControl);
}
