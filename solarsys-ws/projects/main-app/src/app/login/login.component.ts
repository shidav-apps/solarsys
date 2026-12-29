import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import { afterNextRender, Component, inject, Injector, signal } from '@angular/core';
import { disabled, email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { FirebaseError } from 'firebase/app';
import { LibButton } from '../../lib/button';
import { LibDivider } from '../../lib/divider';
import { LibFormField, LibFormFieldControl } from '../../lib/form-field';
import { LibIcon } from '../../lib/icon';
import { LibTextInput } from '../../lib/text-input';
import { AuthStore } from '../auth/store/auth.store';

@Component({
  selector: 'sol-login',
  imports: [FormField, FormRoot, LibButton, LibDivider, LibFormField, LibFormFieldControl, LibIcon, LibTextInput, NgOptimizedImage],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class Login {
  protected readonly auth = inject(AuthStore);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  protected readonly credentials = signal({ email: '', password: '' });
  protected readonly loginForm = form(
    this.credentials,
    (path) => {
      disabled(path, { when: ({ state }) => state.submitting() || this.auth.session().status === 'authenticated' });
      required(path.email, { message: 'יש להזין כתובת דואר אלקטרוני.' });
      email(path.email, { message: 'יש להזין כתובת דואר אלקטרוני תקינה.' });
      required(path.password, { message: 'יש להזין סיסמה.' });
    },
    {
      submission: {
        action: async (field) => {
          const { email: address, password } = field().value();
          const focusedElement = this.document.activeElement;
          try {
            await this.auth.signIn(address.trim(), password);
            return undefined;
          } catch (error) {
            if (error instanceof FirebaseError) {
              const invalidEmail = error.code === 'auth/invalid-email';
              const invalidCredentials =
                error.code === 'auth/invalid-credential' ||
                error.code === 'auth/wrong-password' ||
                error.code === 'auth/user-not-found';
              if (invalidEmail || invalidCredentials) {
                afterNextRender(() => {
                  if (
                    this.document.hasFocus() &&
                    (this.document.activeElement === focusedElement ||
                      this.document.activeElement === this.document.body)
                  ) {
                    field.email().focusBoundControl();
                  }
                }, { injector: this.injector });
                if (invalidEmail) {
                  return {
                    kind: 'server-email',
                    message: 'יש להזין כתובת דואר אלקטרוני תקינה.',
                    fieldTree: field.email,
                  };
                }
                return {
                  kind: 'invalid-credentials',
                  message: 'לא ניתן להתחבר. יש לבדוק את פרטי ההתחברות ולנסות שוב.',
                };
              }
            }
            throw error;
          }
        },
        onInvalid: (field) => {
          if (field().getError('invalid-credentials')) {
            field.email().focusBoundControl();
          } else {
            field().errorSummary()[0]?.fieldTree().focusBoundControl();
          }
        },
      },
    },
  );
  protected readonly showPassword = signal(false);

  constructor() {
    afterNextRender(() => this.loginForm.email().focusBoundControl());
  }
}
