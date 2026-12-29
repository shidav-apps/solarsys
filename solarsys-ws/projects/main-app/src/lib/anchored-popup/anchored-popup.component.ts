import { OverlayModule, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { Component, ElementRef, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'lib-anchored-popup',
  imports: [OverlayModule],
  templateUrl: './anchored-popup.component.html',
  styleUrl: './anchored-popup.component.scss',
})
export class LibAnchoredPopup {
  readonly anchor = input.required<CdkOverlayOrigin>();
  readonly label = input.required<string>();
  readonly width = input<number | null>(null);
  readonly open = input(false);
  readonly constrainContent = input(false);
  readonly dismissed = output<void>();
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 6 },
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 6 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -6 },
    { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -6 },
  ];

  protected onAttach(): void {
    queueMicrotask(() => {
      const panel = this.panel()?.nativeElement;
      const target = panel?.querySelector<HTMLElement>('[data-popup-initial-focus]') ??
        panel?.querySelector<HTMLElement>('input:not([disabled]), button:not([disabled]), [tabindex="0"]');
      (target ?? panel)?.focus();
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.dismiss();
    }
  }

  protected onOutsideClick(event: MouseEvent): void {
    if (event.target instanceof Node && this.anchor().elementRef.nativeElement.contains(event.target)) return;
    this.dismiss();
  }

  protected dismiss(): void {
    this.dismissed.emit();
    this.anchor().elementRef.nativeElement.focus();
  }
}
