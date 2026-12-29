const assert = require('node:assert/strict');
const { test } = require('node:test');
const { buildProofOfConcept, normalizeCallTypes } = require('../lib/api/sql/sql-data.service');
const { queryMockDashboard } = require('../lib/api/dashboard-query');
const dataService = require('../lib/api/sql/sql-data.service');
const { sqlApi } = require('../lib/api/sql/sql-api');

const callTypes = normalizeCallTypes([
  { Service_Call_Code: ' T1 ', Service_Call_Description: ' Type ' },
]);
const customers = [
  { Customer_Code: ' C1 ', Customer_Name: ' Customer ' },
  { Customer_Code: ' C2 ', Customer_Name: ' ' },
];
const sites = [
  { Site_Code: ' S1 ', Site_Name: ' Site 1 ', Site_Adress: ' Address ', Site_Area: ' A1 ', Customer_Code: ' C1 ' },
  { Site_Code: ' S2 ', Site_Name: ' Site 2 ', Site_Adress: ' ', Site_Area: ' A2 ', Customer_Code: ' ' },
  { Site_Code: ' S3 ', Site_Name: ' Site 3 ', Site_Adress: ' ', Site_Area: ' ', Customer_Code: ' C2 ' },
];
const areas = [
  { Area_Code: ' A1 ', Area_Description: ' Area ' },
  { Area_Code: ' A2 ', Area_Description: ' First ' },
  { Area_Code: ' A2 ', Area_Description: ' Second ' },
];
const build = (overrides = {}) => buildProofOfConcept(
  overrides.callTypes ?? callTypes, overrides.customers ?? customers,
  overrides.sites ?? sites, overrides.areas ?? areas,
);

test('maps SQL references and explicitly labels incomplete relationships', () => {
  const { metadata, rows } = build();
  assert.equal(metadata.sites.length, 3);
  const [first, second, third] = metadata.sites;
  assert.deepEqual(first.customer, { id: 'sql-customer:C1', name: 'Customer' });
  assert.deepEqual(first.region, { id: 'sql-area:A1', name: 'Area' });
  assert.equal(first.address, 'Address');
  assert.equal(second.address, '');
  assert.match(second.customer.id, /^poc-customer:/);
  assert.match(second.customer.name, /לדוגמה/);
  assert.match(second.region.id, /^poc-region:/);
  assert.match(second.region.name, /לדוגמה/);
  assert.equal(third.customer.name, 'שם לא ידוע');
  assert.match(third.region.id, /^poc-region:/);
  assert.ok(metadata.sites.every((site) => site.contacts.length === 0));
  assert.ok(rows.every((row) => metadata.sites.some((site) =>
    site.id === row.site.id && site.customer.id === row.customer.id && site.region.id === row.region.id)));
});

test('revision tracks real data changes and is stable under input reordering', () => {
  const initial = build();
  assert.equal(initial.revision, build({ sites: [...sites].reverse(), customers: [...customers].reverse(), areas: [...areas].reverse() }).revision);
  for (const changed of [
    { sites: [{ ...sites[0], Site_Adress: 'New address' }, ...sites.slice(1)] },
    { customers: [{ ...customers[0], Customer_Name: 'New customer' }, customers[1]] },
    { areas: [{ ...areas[0], Area_Description: 'New area' }, ...areas.slice(1)] },
    { callTypes: [{ id: 'T1', label: 'New type' }] },
  ]) assert.notEqual(initial.revision, build(changed).revision);
});

test('rejects duplicate site and customer codes instead of dropping data', () => {
  assert.throws(() => build({ sites: [...sites, sites[0]] }), { code: 'failed-precondition' });
  assert.throws(() => build({ customers: [...customers, customers[0]] }), { code: 'failed-precondition' });
});

test('filters and paginates synthetic calls by their SQL site and customer', () => {
  const { metadata, rows } = build();
  const filters = {
    statuses: [], priorities: [], sla: [], siteIds: [metadata.sites[0].id], regionIds: [],
    customerIds: [metadata.sites[0].customer.id], callTypeIds: [], technicians: [], billable: [],
    scheduled: null, opened: null, text: null,
  };
  const query = { filters, sort: { field: 'openedAt', direction: 'desc' } };
  const first = queryMockDashboard(rows, { query, page: { limit: 3, continuation: null } }, Date.now());
  assert.equal(first.rows.length, 3);
  assert.ok(first.continuation);
  const second = queryMockDashboard(rows, { query, page: { limit: 3, continuation: first.continuation } }, Date.now());
  assert.ok(second.rows.every((row) => row.site.id === metadata.sites[0].id));
  assert.ok(second.rows.every((row) => !first.rows.some((item) => item.id === row.id)));
});

test('SQL continuation rejects changes to mapped site data', async () => {
  const original = dataService.loadProofOfConcept;
  let data = build();
  dataService.loadProofOfConcept = async () => data;
  try {
    const api = sqlApi({ uid: 'test' });
    const query = {
      filters: {
        statuses: [], priorities: [], sla: [], siteIds: [], regionIds: [], customerIds: [],
        callTypeIds: [], technicians: [], billable: [], scheduled: null, opened: null, text: null,
      },
      sort: { field: 'openedAt', direction: 'desc' },
    };
    const first = await api.queryDashboard({ query, page: { limit: 3, continuation: null } });
    assert.ok(first.continuation);
    const next = await api.queryDashboard({ query, page: { limit: 3, continuation: first.continuation } });
    assert.equal(next.rows.length, 3);
    data = build({ sites: [{ ...sites[0], Site_Name: 'Changed' }, ...sites.slice(1)] });
    await assert.rejects(
      api.queryDashboard({ query, page: { limit: 3, continuation: first.continuation } }),
      { code: 'failed-precondition' },
    );
  } finally {
    dataService.loadProofOfConcept = original;
  }
});
