import { EnvironmentInjector, inject, InjectionToken, runInInjectionContext, Service } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';
import type { Api, Model } from '@common-model';
import { invokeFirebaseCallableWithAbort } from '../../lib/firebase';

export interface ApiContract {
  getApplicationMetadata(signal?: AbortSignal): Promise<Api.GetApplicationMetadataResponse>;
  getDashboardCounts(request: Api.GetDashboardCountsRequest, signal?: AbortSignal): Promise<Model.DashboardCounts>;
  queryDashboard(request: Api.QueryDashboardRequest, signal?: AbortSignal): Promise<Api.QueryDashboardResponse>;
}

export const API_SERVICE = new InjectionToken<ApiContract>('ApiService');

@Service({ autoProvided: false })
export class ApiService implements ApiContract {
  private readonly functions = inject(Functions);
  private readonly injector = inject(EnvironmentInjector);

  getApplicationMetadata(signal?: AbortSignal): Promise<Api.GetApplicationMetadataResponse> {
    return this.call<void, Api.GetApplicationMetadataResponse>('getApplicationMetadata', undefined, signal);
  }

  async getDashboardCounts(request: Api.GetDashboardCountsRequest, signal?: AbortSignal): Promise<Model.DashboardCounts> {
    return (await this.call<Api.GetDashboardCountsRequest, Api.GetDashboardCountsResponse>(
      'getDashboardCounts', request, signal,
    )).counts;
  }

  queryDashboard(request: Api.QueryDashboardRequest, signal?: AbortSignal): Promise<Api.QueryDashboardResponse> {
    return this.call<Api.QueryDashboardRequest, Api.QueryDashboardResponse>('queryDashboard', request, signal);
  }

  private call<Request, Response>(name: string, request: Request, signal?: AbortSignal): Promise<Response> {
    return invokeFirebaseCallableWithAbort(async (callSignal) => {
      const callable = runInInjectionContext(this.injector, () => httpsCallable<Request, Response>(
        this.functions, name, { signal: callSignal },
      ));
      return (await (request === undefined ? callable() : callable(request))).data;
    }, signal);
  }
}
