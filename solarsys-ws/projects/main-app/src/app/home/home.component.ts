import { Component, inject, signal } from '@angular/core';
import { LibButton } from '../../lib/button';
import { AuthStore } from '../auth/store/auth.store';

@Component({
  selector: 'sol-home',
  imports: [LibButton],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class Home {
  protected readonly auth = inject(AuthStore);
  protected readonly signingOut = signal(false);
  protected readonly error = signal('');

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
