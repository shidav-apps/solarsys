import { DOCUMENT } from '@angular/common';
import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withViewTransitions } from '@angular/router';
import { environment } from '../environments/environment';
import {
  provideFirebaseConfig,
  withFirebaseAuth,
  withFirebaseFunctions,
  withFirebaseStorage,
} from '../lib/firebase';
import { provideApi } from './api/api.providers';
import { provideAuthAwareRouting } from './auth/auth-routing';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withViewTransitions({
      skipInitialTransition: true,
      onViewTransitionCreated: ({ transition, from, to }) => {
        const reducedMotion = inject(DOCUMENT).defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion || from.firstChild?.routeConfig?.data?.['transitionPage'] !== 'login' ||
            to.firstChild?.routeConfig?.data?.['transitionPage'] !== 'authenticated') {
          transition.skipTransition();
        }
      },
    })),
    provideApi(),
    provideFirebaseConfig(
      environment.firebase,
      withFirebaseAuth(environment.useEmulators),
      withFirebaseFunctions(environment.firebaseFunctionsRegion, environment.useEmulators),
      withFirebaseStorage(environment.useEmulators),
    ),
    provideAuthAwareRouting(),
  ],
};
