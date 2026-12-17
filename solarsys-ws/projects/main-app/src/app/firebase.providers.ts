import {
  EnvironmentProviders,
  InjectionToken,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';
import { FirebaseApp, initializeApp } from 'firebase/app';
import { Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import { FirebaseStorage, connectStorageEmulator, getStorage } from 'firebase/storage';
import { environment } from '../environments/environment';

export const FIREBASE_APP = new InjectionToken<FirebaseApp>('FIREBASE_APP');
export const FIREBASE_AUTH = new InjectionToken<Auth>('FIREBASE_AUTH');
export const FIREBASE_STORAGE = new InjectionToken<FirebaseStorage>('FIREBASE_STORAGE');

function createAuth(app: FirebaseApp): Auth {
  const auth = getAuth(app);

  if (environment.useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  }

  return auth;
}

function createStorage(app: FirebaseApp): FirebaseStorage {
  const storage = getStorage(app);

  if (environment.useEmulators) {
    connectStorageEmulator(storage, '127.0.0.1', 9199);
  }

  return storage;
}

export function provideFirebase(): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: FIREBASE_APP,
      useFactory: () => initializeApp(environment.firebase),
    },
    {
      provide: FIREBASE_AUTH,
      deps: [FIREBASE_APP],
      useFactory: createAuth,
    },
    {
      provide: FIREBASE_STORAGE,
      deps: [FIREBASE_APP],
      useFactory: createStorage,
    },
    provideEnvironmentInitializer(() => {
      inject(FIREBASE_AUTH);
      inject(FIREBASE_STORAGE);
    }),
  ]);
}
