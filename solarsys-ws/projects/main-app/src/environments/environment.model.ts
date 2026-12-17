import type { FirebaseOptions } from 'firebase/app';

interface BaseEnvironment {
  readonly firebase: FirebaseOptions;
  readonly firebaseFunctionsRegion: string;
}

export type AppEnvironment =
  | (BaseEnvironment & {
      readonly name: 'local';
      readonly isLocal: true;
      readonly useEmulators: boolean;
    })
  | (BaseEnvironment & {
      readonly name: 'dev' | 'prod';
      readonly isLocal: false;
      readonly useEmulators: false;
    });
