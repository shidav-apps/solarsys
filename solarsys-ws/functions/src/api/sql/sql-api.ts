import { HttpsError } from 'firebase-functions/v2/https';
import { type BackendApiFactory } from '../api';
import { countMockDashboard, queryMockDashboard } from '../dashboard-query';
import { loadProofOfConcept } from './sql-data.service';

function unwrapContinuation(token: string | null, revision: string): string | null {
  if (token === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(decodeURIComponent(token));
  } catch {
    throw new HttpsError('invalid-argument', 'Invalid dashboard continuation');
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value) ||
      Object.keys(value).length !== 3 || !('version' in value) || value.version !== 1 ||
      !('revision' in value) || typeof value.revision !== 'string' ||
      !/^[0-9a-f]{64}$/.test(value.revision) ||
      !('continuation' in value) || typeof value.continuation !== 'string' || !value.continuation) {
    throw new HttpsError('invalid-argument', 'Invalid dashboard continuation');
  }
  if (value.revision !== revision) {
    throw new HttpsError('failed-precondition', 'Dashboard data changed; restart query');
  }
  return value.continuation;
}

export const sqlApi: BackendApiFactory = (auth, signal) => {
  if (!auth) throw new HttpsError('unauthenticated', 'Authentication required');
  const checkAbort = (): void => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  };
  const load = async () => {
    checkAbort();
    const data = await loadProofOfConcept();
    checkAbort();
    return data;
  };
  return {
    async getApplicationMetadata() {
      return (await load()).metadata;
    },
    async getDashboardCounts(request) {
      const { rows } = await load();
      const counts = countMockDashboard(rows, Date.now(), request.scheduled);
      checkAbort();
      return { counts };
    },
    async queryDashboard(request) {
      const { rows, revision } = await load();
      const continuation = unwrapContinuation(request.page.continuation, revision);
      const result = queryMockDashboard(rows, { ...request, page: { ...request.page, continuation } }, Date.now());
      checkAbort();
      return {
        ...result,
        continuation: result.continuation === null ? null : encodeURIComponent(JSON.stringify({
          version: 1, revision, continuation: result.continuation,
        })),
      };
    },
  };
};
