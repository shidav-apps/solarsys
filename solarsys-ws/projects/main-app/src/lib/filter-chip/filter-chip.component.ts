import { CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Component, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'lib-filter-chip',
  exportAs: 'libFilterChip',
  host: { '[class.active]': 'active()', '[class.open]': 'open()' },
  imports: [CdkOverlayOrigin],
  templateUrl: './filter-chip.component.html',
  styleUrl: './filter-chip.component.scss',
})
export class LibFilterChip {
  readonly label = input.required<string>();
  readonly clearLabel = input.required<string>();
  readonly summary = input('');
  readonly active = input(false);
  readonly open = input(false);
  readonly openChange = output<void>();
  readonly clear = output<void>();
  readonly origin = viewChild.required(CdkOverlayOrigin);
}
