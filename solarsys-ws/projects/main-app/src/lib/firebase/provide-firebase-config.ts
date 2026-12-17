import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { FirebaseOptions } from '@angular/fire/app';
import { FirebaseFeature } from './firebase-features';
import { firebaseProvider } from './firebase-providers';

export function provideFirebaseConfig(
  config: FirebaseOptions,
  ...features: FirebaseFeature[]
): EnvironmentProviders {
  return makeEnvironmentProviders([
    firebaseProvider(config),
    ...features.map((feature) => feature.providers),
  ]);
}
