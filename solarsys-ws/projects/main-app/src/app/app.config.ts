import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { environment } from '../environments/environment';
import {
  provideFirebaseConfig,
  withFirebaseAuth,
  withFirebaseFunctions,
  withFirebaseStorage,
} from '../lib/firebase';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideFirebaseConfig(
      environment.firebase,
      withFirebaseAuth(environment.useEmulators),
      withFirebaseFunctions(environment.firebaseFunctionsRegion, environment.useEmulators),
      withFirebaseStorage(environment.useEmulators),
    ),
  ],
};
