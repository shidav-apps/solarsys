import { EnvironmentProviders } from '@angular/core';
import { FirebaseOptions, initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { connectAuthEmulator, getAuth, provideAuth } from '@angular/fire/auth';
import { connectFirestoreEmulator, getFirestore, provideFirestore } from '@angular/fire/firestore';
import { connectFunctionsEmulator, getFunctions, provideFunctions } from '@angular/fire/functions';
import { connectStorageEmulator, getStorage, provideStorage } from '@angular/fire/storage';
import { FirebaseEmulatorOverrides } from './firebase-features';

interface FirebaseEmulatorEndpoint {
  readonly host: string;
  readonly port: number;
}

const defaultEmulatorEndpoints = {
  auth: { host: '127.0.0.1', port: 9099 },
  firestore: { host: '127.0.0.1', port: 8080 },
  functions: { host: '127.0.0.1', port: 5001 },
  storage: { host: '127.0.0.1', port: 9199 },
} as const satisfies Record<string, FirebaseEmulatorEndpoint>;

function resolveEmulatorEndpoint(
  defaults: FirebaseEmulatorEndpoint,
  overrides?: FirebaseEmulatorOverrides,
): FirebaseEmulatorEndpoint {
  return {
    host: overrides?.host ?? defaults.host,
    port: overrides?.port ?? defaults.port,
  };
}

export function firebaseProvider(config: FirebaseOptions): EnvironmentProviders {
  return provideFirebaseApp(() => initializeApp(config));
}

export function authProvider(
  useEmulator = false,
  emulator?: FirebaseEmulatorOverrides,
): EnvironmentProviders {
  return provideAuth(() => {
    const auth = getAuth();

    if (useEmulator) {
      const { host, port } = resolveEmulatorEndpoint(defaultEmulatorEndpoints.auth, emulator);
      connectAuthEmulator(auth, `http://${host}:${port}`, { disableWarnings: true });
    }

    return auth;
  });
}

export function functionsProvider(
  region: string,
  useEmulator = false,
  emulator?: FirebaseEmulatorOverrides,
): EnvironmentProviders {
  return provideFunctions(() => {
    const functions = getFunctions(undefined, region);

    if (useEmulator) {
      const { host, port } = resolveEmulatorEndpoint(defaultEmulatorEndpoints.functions, emulator);
      connectFunctionsEmulator(functions, host, port);
    }

    return functions;
  });
}

export function firestoreProvider(
  useEmulator = false,
  emulator?: FirebaseEmulatorOverrides,
): EnvironmentProviders {
  return provideFirestore(() => {
    const firestore = getFirestore();

    if (useEmulator) {
      const { host, port } = resolveEmulatorEndpoint(defaultEmulatorEndpoints.firestore, emulator);
      connectFirestoreEmulator(firestore, host, port);
    }

    return firestore;
  });
}

export function storageProvider(
  useEmulator = false,
  emulator?: FirebaseEmulatorOverrides,
): EnvironmentProviders {
  return provideStorage(() => {
    const storage = getStorage();

    if (useEmulator) {
      const { host, port } = resolveEmulatorEndpoint(defaultEmulatorEndpoints.storage, emulator);
      connectStorageEmulator(storage, host, port);
    }

    return storage;
  });
}
