import type { Provider } from '@angular/core';
import { API_SERVICE } from './api.service';
import { MockApiService } from './mock/mock-api.service';

export function provideApi(): Provider {
  return { provide: API_SERVICE, useClass: MockApiService };
}
