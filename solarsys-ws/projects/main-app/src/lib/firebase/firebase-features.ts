import { EnvironmentProviders } from '@angular/core';
import {
  authProvider,
  firestoreProvider,
  functionsProvider,
  storageProvider,
} from './firebase-providers';

export interface FirebaseEmulatorOverrides {
  readonly host?: string;
  readonly port?: number;
}

export interface FirebaseFeature {
  readonly providers: EnvironmentProviders;
}

export function withFirebaseAuth(
  useEmulator = false,
  emulator?: FirebaseEmulatorOverrides,
): FirebaseFeature {
  return {
    providers: authProvider(useEmulator, emulator),
  };
}

export function withFirebaseFunctions(
  region: string,
  useEmulator = false,
  emulator?: FirebaseEmulatorOverrides,
): FirebaseFeature {
  return {
    providers: functionsProvider(region, useEmulator, emulator),
  };
}

export function withFirebaseFirestore(
  useEmulator = false,
  emulator?: FirebaseEmulatorOverrides,
): FirebaseFeature {
  return {
    providers: firestoreProvider(useEmulator, emulator),
  };
}

export function withFirebaseStorage(
  useEmulator = false,
  emulator?: FirebaseEmulatorOverrides,
): FirebaseFeature {
  return {
    providers: storageProvider(useEmulator, emulator),
  };
}
