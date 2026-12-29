import type { Provider } from '@angular/core';
import { API_SERVICE, ApiService } from './api.service';

export function provideApi(): Provider[] {
  return [{ provide: API_SERVICE, useClass: ApiService }];
}
