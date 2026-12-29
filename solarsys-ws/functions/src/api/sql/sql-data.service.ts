import { createHash } from 'node:crypto';
import { error, warn } from 'firebase-functions/logger';
import { HttpsError } from 'firebase-functions/v2/https';
import type { Model } from '@common-model';
import { mockApplicationMetadata, mockDashboardCalls } from '../mock/mock-data';
import { getSqlDatabase, sqlFailure } from './sql-connection';

type SourceRow = {
  readonly Service_Call_Code: unknown;
  readonly Service_Call_Description: unknown;
};

type CustomerRow = {
  readonly Customer_Code: unknown;
  readonly Customer_Name: unknown;
};

type SiteRow = {
  readonly Site_Code: unknown;
  readonly Site_Name: unknown;
  readonly Site_Adress: unknown;
  readonly Site_Area: unknown;
  readonly Customer_Code: unknown;
};

type AreaRow = {
  readonly Area_Code: unknown;
  readonly Area_Description: unknown;
};

function text(value: unknown): string {
  if (typeof value !== 'string') return invalidReferenceData();
  return value.trim();
}

function invalidReferenceData(): never {
  error('Invalid SQL reference data');
  throw new HttpsError('failed-precondition', 'SQL reference data is invalid');
}

export function normalizeCallTypes(rows: readonly SourceRow[]): Model.ReferenceOption[] {
  if (rows.length === 0 || rows.length > 100) return invalidReferenceData();
  const ids = new Set<string>();
  const options = rows.map((row) => {
    if (typeof row.Service_Call_Code !== 'string' || typeof row.Service_Call_Description !== 'string') {
      return invalidReferenceData();
    }
    const id = row.Service_Call_Code.trim();
    const label = row.Service_Call_Description.trim();
    if (!id || !label || ids.has(id)) return invalidReferenceData();
    ids.add(id);
    return { id, label };
  });
  return options.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function buildProofOfConcept(
  options: readonly Model.ReferenceOption[],
  customerRows: readonly CustomerRow[],
  siteRows: readonly SiteRow[],
  areaRows: readonly AreaRow[],
) {
  if (!customerRows.length || customerRows.length > 10000 ||
      !siteRows.length || siteRows.length > 10000 || areaRows.length > 1000) {
    return invalidReferenceData();
  }
  const customers = new Map<string, Model.Customer>();
  for (const row of customerRows) {
    const code = text(row.Customer_Code);
    const name = text(row.Customer_Name);
    if (!code || customers.has(code)) return invalidReferenceData();
    customers.set(code, { id: `sql-customer:${code}`, name: name || 'שם לא ידוע' });
  }
  const areas = new Map<string, Model.Region | null>();
  for (const row of areaRows) {
    const code = text(row.Area_Code);
    const name = text(row.Area_Description);
    if (!code || !name || areas.has(code)) {
      areas.set(code, null);
    } else {
      areas.set(code, { id: `sql-area:${code}`, name });
    }
  }
  const mockSites = mockApplicationMetadata.sites;
  if (!mockSites.length) return invalidReferenceData();
  const ids = new Set<string>();
  let mockCustomers = 0;
  let mockRegions = 0;
  const sites = siteRows.map((row) => {
    const code = text(row.Site_Code);
    const name = text(row.Site_Name);
    const address = text(row.Site_Adress);
    const customerCode = text(row.Customer_Code);
    const areaCode = text(row.Site_Area);
    if (!code || !name || ids.has(code)) return invalidReferenceData();
    ids.add(code);
    return { code, name, address, customerCode, areaCode };
  }).sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : 0)
    .map((site, index): Model.Site => {
      const fixture = mockSites[index % mockSites.length];
      if (!fixture) return invalidReferenceData();
      let customer = customers.get(site.customerCode);
      if (!customer) {
        mockCustomers++;
        customer = { id: `poc-customer:${fixture.customer.id}`, name: `${fixture.customer.name} (לדוגמה)` };
      }
      let region = areas.get(site.areaCode);
      if (!region) {
        mockRegions++;
        region = { id: `poc-region:${fixture.region.id}`, name: `${fixture.region.name} (לדוגמה)` };
      }
      return {
        id: `sql-site:${site.code}`, code: site.code, name: site.name, address: site.address,
        customer, region, contacts: [],
      };
    });
  if (mockCustomers || mockRegions) {
    warn('SQL reference data uses synthetic fallbacks', { sitesWithSyntheticCustomer: mockCustomers, sitesWithSyntheticRegion: mockRegions });
  }
  const diagnoses = options.map(({ id }) => ({
    id: `poc-diagnosis:${id}`, label: 'אבחון לדוגמה', callTypeId: id,
  }));
  const metadata = { ...mockApplicationMetadata, sites, callTypes: options, diagnoses };
  const rows = mockDashboardCalls.map((row, index) => {
    const callType = options[index % options.length];
    const diagnosis = diagnoses[index % diagnoses.length];
    if (!callType || !diagnosis) return invalidReferenceData();
    const fixtureSite = mockSites.find((candidate) => candidate.id === row.site.id);
    if (!fixtureSite || fixtureSite.code !== row.site.code || fixtureSite.name !== row.site.name ||
        fixtureSite.customer.id !== row.customer.id || fixtureSite.customer.name !== row.customer.name ||
        fixtureSite.region.id !== row.region.id || fixtureSite.region.name !== row.region.name ||
        (row.technician !== null && !metadata.technicians.some((item) =>
          item.id === row.technician?.id && item.label === row.technician.label)) ||
        (row.awaitingSubtype !== null && !metadata.awaitingSubtypes.some((item) =>
          item.id === row.awaitingSubtype?.id && item.label === row.awaitingSubtype.label))) {
      throw new HttpsError('failed-precondition', 'Synthetic dashboard data is invalid');
    }
    const siteIndex = sites.length > mockDashboardCalls.length
      ? Math.floor(index * sites.length / mockDashboardCalls.length)
      : index % sites.length;
    const site = sites[siteIndex];
    if (!site) return invalidReferenceData();
    return {
      ...row, site: { id: site.id, code: site.code, name: site.name },
      customer: site.customer, region: site.region, callType, diagnosis,
    };
  });
  const revision = createHash('sha256')
    .update(JSON.stringify({ options, sites }), 'utf8')
    .digest('hex');
  return { metadata, rows, revision };
}

export async function loadProofOfConcept() {
  try {
    const { db } = await getSqlDatabase();
    const [callTypes, customers, sites, areas] = await Promise.all([
      db.selectFrom('dbo.Callings_Types')
        .select(['Service_Call_Code', 'Service_Call_Description'])
        .top(101).orderBy('Service_Call_Code').execute(),
      db.selectFrom('dbo.Customers')
        .select(['Customer_Code', 'Customer_Name']).top(10001).execute(),
      db.selectFrom('dbo.Solar_Sites')
        .select(['Site_Code', 'Site_Name', 'Site_Adress', 'Site_Area', 'Customer_Code'])
        .top(10001).execute(),
      db.selectFrom('dbo.Sites_Areas')
        .select(['Area_Code', 'Area_Description']).top(1001).execute(),
    ]);
    return buildProofOfConcept(normalizeCallTypes(callTypes), customers, sites, areas);
  } catch (cause) {
    throw sqlFailure(cause, 'query');
  }
}
