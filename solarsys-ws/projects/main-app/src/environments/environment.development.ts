import type { AppEnvironment } from './environment.model';

export const environment = {
  name: 'dev',
  isLocal: false,
  useEmulators: false,
  firebaseFunctionsRegion: 'me-west1',
  firebase: {
    projectId: 'solarsys-dev',
    appId: '1:171199085972:web:f3e4f68d235eea8b88e381',
    storageBucket: 'solarsys-dev.firebasestorage.app',
    apiKey: 'AIzaSyAPUOrVtJn6buuJZzMI63u0axuwxSO5Y0Y',
    authDomain: 'solarsys-dev.firebaseapp.com',
    messagingSenderId: '171199085972',
  },
} satisfies AppEnvironment;
