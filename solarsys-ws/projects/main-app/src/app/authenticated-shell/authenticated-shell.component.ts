import { NgOptimizedImage } from '@angular/common';
import { AnimationCallbackEvent, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LibButton } from '../../lib/button';
import { AuthStore } from '../auth/store/auth.store';
import { ReferenceDataStore } from '../reference-data/store/reference-data.store';

@Component({
  selector: 'sol-authenticated-shell',
  imports: [NgOptimizedImage, RouterLink, RouterOutlet, LibButton],
  templateUrl: './authenticated-shell.component.html',
  styleUrl: './authenticated-shell.component.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeMenu()',
  },
})
export class AuthenticatedShell {
  protected readonly references = inject(ReferenceDataStore);
  protected readonly auth = inject(AuthStore);
  protected readonly menuOpen = signal(false);
  protected readonly signingOut = signal(false);
  protected readonly error = signal('');
  private readonly account = viewChild.required<ElementRef<HTMLElement>>('account');
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  protected readonly userName = computed(() => {
    const session = this.auth.session();
    return session.status === 'authenticated'
      ? session.user.displayName || session.user.email || 'משתמש'
      : '';
  });
  protected readonly initials = computed(() => this.userName().trim().slice(0, 2).toLocaleUpperCase());

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    if (this.menuOpen()) {
      this.menuOpen.set(false);
      this.menuButton()?.nativeElement.focus();
    }
  }

  protected animateMenuLeave(event: AnimationCallbackEvent): void {
    event.target.setAttribute('inert', '');
    event.target.classList.add('user-menu-leave');
    const animations = event.target.getAnimations();
    if (animations.length === 0) {
      event.animationComplete();
      return;
    }
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => event.animationComplete());
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (event.target instanceof Node && !this.account().nativeElement.contains(event.target)) {
      this.menuOpen.set(false);
    }
  }

  protected async logout(): Promise<void> {
    this.signingOut.set(true);
    this.error.set('');
    try {
      await this.auth.signOut();
    } catch (error) {
      console.error('Unable to sign out', error);
      this.error.set('לא ניתן לצאת מהחשבון. יש לנסות שוב.');
    } finally {
      this.signingOut.set(false);
    }
  }
}
