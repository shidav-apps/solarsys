/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import {setGlobalOptions} from "firebase-functions";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import type {CallableRequest} from "firebase-functions/v2/https";
import {error} from "firebase-functions/logger";
import type {Api} from "@common-model";
import type {BackendApi} from "./api/api";
import {resolveBackendEnvironment} from "./api/environment";
import {validateGetDashboardCountsRequest, validateQueryDashboardRequest} from "./api/validation";

// Start writing functions
// https://firebase.google.com/docs/functions/typescript

// For cost control, you can set the maximum number of containers that can be
// running at the same time. This helps mitigate the impact of unexpected
// traffic spikes by instead downgrading performance. This limit is a
// per-function limit. You can override the limit for each function using the
// `maxInstances` option in the function's options, e.g.
// `onRequest({ maxInstances: 5 }, (req, res) => { ... })`.
// NOTE: setGlobalOptions does not apply to functions using the v1 API. V1
// functions should each use functions.runWith({ maxInstances: 10 }) instead.
// In the v1 API, each function can only serve one request per container, so
// this will be the maximum concurrent request count.
setGlobalOptions({region: "me-west1", maxInstances: 10});

async function handle<TRequest, TResponse>(
  request: CallableRequest<TRequest>,
  signal: AbortSignal | undefined,
  operation: (backendApi: BackendApi) => Promise<TResponse>
): Promise<TResponse> {
  try {
    const environment = resolveBackendEnvironment();
    let backendApi: BackendApi;

    switch (environment) {
    case "local-mock": {
      const {mockApi} = await import("./api/mock/mock-api.js");
      backendApi = mockApi(request.auth, signal);
      break;
    }
    case "local-sql":
    case "dev":
    case "prod": {
      const {sqlApi} = await import("./api/sql/sql-api.js");
      backendApi = sqlApi(request.auth, signal);
      break;
    }
    default: {
      const exhaustive: never = environment;
      throw new Error(`Unknown backend environment: ${exhaustive}`);
    }
    }

    return await operation(backendApi);
  } catch (cause) {
    if (cause instanceof HttpsError) throw cause;
    error("Backend API operation failed", cause);
    throw new HttpsError("internal", "Unable to complete request");
  }
}

export const getApplicationMetadata = onCall<void, Promise<Api.GetApplicationMetadataResponse>>((request, response) =>
  handle(request, response?.signal, (backendApi) => backendApi.getApplicationMetadata()));

export const getDashboardCounts = onCall<Api.GetDashboardCountsRequest, Promise<Api.GetDashboardCountsResponse>>((request, response) =>
  handle(request, response?.signal, (backendApi) => backendApi.getDashboardCounts(validateGetDashboardCountsRequest(request.data))));

export const queryDashboard = onCall<Api.QueryDashboardRequest, Promise<Api.QueryDashboardResponse>>((request, response) =>
  handle(request, response?.signal, (backendApi) => backendApi.queryDashboard(validateQueryDashboardRequest(request.data))));
