import { Service } from '@angular/core';
import type { ApiService } from '../api.service';
import type { Site } from '../models/site';
import { mockDelay } from './mock-delay';
import { mockSites } from './sites';

@Service({ autoProvided: false })
export class MockApiService implements ApiService {
  async getSites(): Promise<readonly Site[]> {
    await mockDelay();
    return mockSites;
  }
}
