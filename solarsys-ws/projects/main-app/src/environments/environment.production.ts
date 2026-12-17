import type { AppEnvironment } from './environment.model';

export const environment = {
  name: 'prod',
  isLocal: false,
  useEmulators: false,
  firebaseFunctionsRegion: 'me-west1',
  firebase: {
    projectId: 'solarsys-prod',
    appId: '1:361915237419:web:1b5f5920ec8a77ea72966e',
    storageBucket: 'solarsys-prod.firebasestorage.app',
    apiKey: 'AIzaSyDmOEH_lrhJH5V9PZHkqPAntDvU3XECIkU',
    authDomain: 'solarsys-prod.firebaseapp.com',
    messagingSenderId: '361915237419',
  },
} satisfies AppEnvironment;
