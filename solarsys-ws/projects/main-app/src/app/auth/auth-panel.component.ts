import {
  ChangeDetectionStrategy,
  Component,
  EnvironmentInjector,
  inject,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  Auth,
  authState,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from '@angular/fire/auth';
import { FirebaseError } from 'firebase/app';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  selector: 'sol-auth-panel',
  styleUrl: './auth-panel.component.scss',
  templateUrl: './auth-panel.component.html',
})
export class AuthPanelComponent {
  private readonly auth = inject(Auth);
  private readonly environmentInjector = inject(EnvironmentInjector);

  protected readonly user = toSignal(authState(this.auth), {
    initialValue: undefined,
  });
  protected readonly isBusy = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly statusMessage = signal<string | null>(null);
  protected readonly credentials = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6)],
    }),
  });

  protected async signIn(): Promise<void> {
    if (!this.validateCredentials()) {
      return;
    }

    const { email, password } = this.credentials.getRawValue();
    await this.runAuthOperation(
      () => signInWithEmailAndPassword(this.auth, email, password),
      'Signed in successfully.',
    );
  }

  protected async signUp(): Promise<void> {
    if (!this.validateCredentials()) {
      return;
    }

    const { email, password } = this.credentials.getRawValue();
    await this.runAuthOperation(
      () => createUserWithEmailAndPassword(this.auth, email, password),
      'Account created successfully.',
    );
  }

  protected async signOut(): Promise<void> {
    await this.runAuthOperation(() => signOut(this.auth), 'Signed out successfully.');
  }

  private validateCredentials(): boolean {
    if (this.credentials.valid) {
      return true;
    }

    this.credentials.markAllAsTouched();
    this.errorMessage.set('Enter a valid email address and a password of at least 6 characters.');
    this.statusMessage.set(null);
    return false;
  }

  private async runAuthOperation(
    operation: () => Promise<unknown>,
    successMessage: string,
  ): Promise<void> {
    this.isBusy.set(true);
    this.errorMessage.set(null);
    this.statusMessage.set(null);

    try {
      await runInInjectionContext(this.environmentInjector, operation);
      this.statusMessage.set(successMessage);
    } catch (error: unknown) {
      console.error('Firebase Authentication operation failed.', error);
      this.errorMessage.set(this.getErrorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }

  private getErrorMessage(error: unknown): string {
    if (!(error instanceof FirebaseError)) {
      return 'Authentication failed unexpectedly. Please try again.';
    }

    switch (error.code) {
      case 'auth/email-already-in-use':
        return 'An account already exists for this email address.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
        return 'The email address or password is incorrect.';
      case 'auth/invalid-email':
        return 'Enter a valid email address.';
      case 'auth/network-request-failed':
        return 'The authentication service could not be reached.';
      case 'auth/operation-not-allowed':
        return 'Email/password authentication is not enabled for this environment.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Wait a moment and try again.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      case 'auth/weak-password':
        return 'Choose a password with at least 6 characters.';
      default:
        return 'Authentication failed. Please try again.';
    }
  }
}
