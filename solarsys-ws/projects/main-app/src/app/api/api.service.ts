import { InjectionToken } from '@angular/core';
import type { Site } from './models/site';

export interface ApiService {
  getSites(): Promise<readonly Site[]>;
}

export const API_SERVICE = new InjectionToken<ApiService>('ApiService');
