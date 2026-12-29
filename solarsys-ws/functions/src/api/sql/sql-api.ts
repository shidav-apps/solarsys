import { HttpsError } from 'firebase-functions/v2/https';
import { type BackendApiFactory } from '../api';

export const sqlApi: BackendApiFactory = (_auth, _signal) => ({
  async getApplicationMetadata() {
    throw new HttpsError('unimplemented', 'SQL-backed API is not implemented');
  },
  async getDashboardCounts(_request) {
    throw new HttpsError('unimplemented', 'SQL-backed API is not implemented');
  },
  async queryDashboard(_request) {
    throw new HttpsError('unimplemented', 'SQL-backed API is not implemented');
  },
});
