import { Component, contentChild, input } from '@angular/core';
import { FormFieldControl } from './form-field-control.directive';

@Component({
  selector: 'sol-form-field',
  templateUrl: './form-field.component.html',
  styleUrl: './form-field.component.scss',
})
export class FormField {
  readonly label = input.required<string>();
  protected readonly control = contentChild.required(FormFieldControl);
}
