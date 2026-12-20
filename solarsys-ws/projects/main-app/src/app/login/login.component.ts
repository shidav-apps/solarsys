import { NgOptimizedImage } from '@angular/common';
import { afterNextRender, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import { AuthStore } from '../auth/auth.store';

@Component({
  selector: 'sol-login',
  imports: [FormField, NgOptimizedImage],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class Login {
  private readonly auth = inject(AuthStore);
  private readonly heading = viewChild<ElementRef<HTMLHeadingElement>>('heading');
  protected readonly credentials = signal({ email: '', password: '' });
  protected readonly loginForm = form(this.credentials, (path) => {
    required(path.email, { message: 'יש להזין כתובת דואר אלקטרוני.' });
    email(path.email, { message: 'יש להזין כתובת דואר אלקטרוני תקינה.' });
    required(path.password, { message: 'יש להזין סיסמה.' });
  });
  protected readonly submitted = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly error = signal('');

  constructor() {
    const isInitialNavigation = inject(Router).lastSuccessfulNavigation() === null;
    if (!isInitialNavigation) {
      afterNextRender(() => this.heading()?.nativeElement.focus());
    }
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    this.error.set('');

    await submit(this.loginForm, {
      action: async () => {
        const { email: address, password } = this.credentials();
        try {
          await this.auth.signIn(address.trim(), password);
        } catch (error) {
          console.error('Unable to sign in', error);
          this.error.set(
            error instanceof FirebaseError && error.code === 'auth/network-request-failed'
              ? 'לא ניתן להתחבר. יש לבדוק את החיבור לאינטרנט ולנסות שוב.'
              : 'לא ניתן להתחבר. יש לבדוק את פרטי ההתחברות ולנסות שוב.',
          );
        }
      },
    });
  }
}
