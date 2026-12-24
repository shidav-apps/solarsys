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

export const mockSites: readonly Site[] = [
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
