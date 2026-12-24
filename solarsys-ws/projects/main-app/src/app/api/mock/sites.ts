import type { Contact, Customer, Region, Site } from '../models/site';

const north: Region = { id: 'north', name: 'צפון' };
const center: Region = { id: 'center', name: 'מרכז' };
const south: Region = { id: 'south', name: 'דרום' };

const naotOr: Customer = { id: 'naot-or', name: 'קיבוץ נאות אור' };
const ofek: Customer = { id: 'ofek', name: 'אופק תעשיות' };
const shdot: Customer = { id: 'shdot-negev', name: 'שדות הנגב אנרגיה' };

const naotContact: Contact = { id: 'contact-naot', name: 'יעל לוי', phone: '050-000-0101' };
const ofekContact: Contact = { id: 'contact-ofek', name: 'עומר כהן', phone: '050-000-0102' };
const shdotContact: Contact = { id: 'contact-shdot', name: 'נועה ישראלי', phone: '050-000-0103' };

const originalSites: readonly Site[] = [
  {
    id: 'naot-dairy',
    code: '1001042',
    name: 'רפת נאות אור',
    address: 'דרך המשק 12, עמק יזרעאל',
    customer: naotOr,
    region: north,
    contacts: [naotContact],
  },
  {
    id: 'naot-field',
    code: '1001043',
    name: 'נאות אור — שדה סולארי',
    address: 'דרך השדות 8, עמק יזרעאל',
    customer: naotOr,
    region: north,
    contacts: [naotContact],
  },
  {
    id: 'ofek-factory',
    code: '1002101',
    name: 'מפעל אופק',
    address: 'רחוב התעשייה 18, פתח תקווה',
    customer: ofek,
    region: center,
    contacts: [ofekContact],
  },
  {
    id: 'ofek-logistics',
    code: '1002102',
    name: 'מרכז לוגיסטי אופק',
    address: 'דרך המלאכה 6, מודיעין',
    customer: ofek,
    region: center,
    contacts: [
      ofekContact,
      { id: 'contact-logistics', name: 'רוני שפירא', phone: '050-000-0104' },
    ],
  },
  {
    id: 'shdot-field',
    code: '1003120',
    name: 'שדות הנגב — שדה א׳',
    address: 'דרך השדות 4, הנגב המערבי',
    customer: shdot,
    region: south,
    contacts: [shdotContact],
  },
  {
    id: 'shdot-packing',
    code: '1003121',
    name: 'בית אריזה שדות הנגב',
    address: 'דרך החממות 15, הנגב המערבי',
    customer: shdot,
    region: south,
    contacts: [],
  },
];

const customerFixtures: readonly {
  readonly customer: Customer;
  readonly region: Region;
  readonly contact: Contact;
  readonly siteCount: number;
}[] = [
  { customer: naotOr, region: north, contact: naotContact, siteCount: 8 },
  { customer: ofek, region: center, contact: ofekContact, siteCount: 12 },
  { customer: shdot, region: south, contact: shdotContact, siteCount: 10 },
  { customer: { id: 'galil-sun', name: 'גליל שמש אנרגיה' }, region: north, contact: { id: 'contact-galil', name: 'מיכל ארז', phone: '050-000-0105' }, siteCount: 9 },
  { customer: { id: 'tal-fields', name: 'שדות טל' }, region: north, contact: { id: 'contact-tal', name: 'אמיר ברק', phone: '050-000-0106' }, siteCount: 11 },
  { customer: { id: 'coast-energy', name: 'אנרגיית החוף' }, region: center, contact: { id: 'contact-coast', name: 'שירה אורן', phone: '050-000-0107' }, siteCount: 7 },
  { customer: { id: 'green-path', name: 'נתיב ירוק' }, region: center, contact: { id: 'contact-path', name: 'עידו רז', phone: '050-000-0108' }, siteCount: 13 },
  { customer: { id: 'arava-light', name: 'אור הערבה' }, region: south, contact: { id: 'contact-arava', name: 'תמר שלו', phone: '050-000-0109' }, siteCount: 6 },
  { customer: { id: 'desert-horizon', name: 'אופק המדבר' }, region: south, contact: { id: 'contact-desert', name: 'איתי גפן', phone: '050-000-0110' }, siteCount: 14 },
  { customer: { id: 'blue-roofs', name: 'גגות כחולים' }, region: center, contact: { id: 'contact-roofs', name: 'רוני שחר', phone: '050-000-0111' }, siteCount: 10 },
];

const siteKinds = [
  'גג מרכז תפעול', 'שדה סולארי', 'גג מחסן', 'מרכז לוגיסטי', 'מבנה משק',
  'גג בית אריזה', 'מאגר מים', 'מרכז שירות', 'גג מפעל', 'מתקן חקלאי',
  'חניון מקורה', 'מבנה משרדים', 'תחנת שאיבה', 'מבנה תעשייה',
];

export const mockSites: readonly Site[] = [
  ...originalSites,
  ...customerFixtures.flatMap(({ customer, region, contact, siteCount }, customerIndex) => {
    const existingCount = originalSites.filter((site) => site.customer.id === customer.id).length;
    return Array.from({ length: siteCount - existingCount }, (_, index): Site => {
      const number = existingCount + index + 1;
      return {
        id: `${customer.id}-site-${number}`,
        code: String(2000000 + customerIndex * 100 + number),
        name: `${siteKinds[(number - 1) % siteKinds.length]} — ${customer.name}`,
        address: `רחוב הדוגמה ${number}, אזור ${region.name}`,
        customer,
        region,
        contacts: [contact],
      };
    });
  }),
];
