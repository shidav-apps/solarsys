import type {
  CallStatus,
  DashboardCallRow,
  Priority,
  ReferenceConfiguration,
} from '../models/dashboard';
import { mockSites } from './sites';

const technicianFirstNames = ['איתי', 'נועה', 'מיכל', 'אמיר', 'שירה', 'עידו', 'תמר', 'רוני', 'גיא', 'מאיה'];
const technicianLastNames = ['ארז', 'ברק', 'גפן', 'שחר', 'שלו'];

export const mockReferenceConfiguration: ReferenceConfiguration = {
  callTypes: [
    { id: 'inverter', label: 'תקלה בממיר' },
    { id: 'communication', label: 'תקשורת וניטור' },
    { id: 'maintenance', label: 'תחזוקה מונעת' },
    { id: 'electrical', label: 'תקלה חשמלית' },
  ],
  diagnoses: [
    { id: 'inverter-fault', callTypeId: 'inverter', label: 'ממיר אינו מייצר' },
    { id: 'communication-fault', callTypeId: 'communication', label: 'אין תקשורת' },
    { id: 'inspection', callTypeId: 'maintenance', label: 'בדיקה תקופתית' },
    { id: 'electrical-fault', callTypeId: 'electrical', label: 'מפסק נותק' },
  ],
  customerReports: [
    { id: 'no-production', label: 'אין ייצור' },
    { id: 'monitoring-alert', label: 'התראה במערכת הניטור' },
    { id: 'inspection-request', label: 'בקשה לבדיקה' },
  ],
  quickChoices: ['no-production', 'monitoring-alert'],
  awaitingSubtypes: [
    { id: 'parts', label: 'ממתינה לחלקים' },
    { id: 'customer', label: 'ממתינה ללקוח' },
    { id: 'review', label: 'ממתינה לבדיקה' },
  ],
  technicians: [
    { id: 'tech-1', label: 'אורי ישראלי' },
    { id: 'tech-2', label: 'דנה לוי' },
    { id: 'tech-3', label: 'אורי ישראלי' },
    { id: 'tech-4', label: 'Alex Cohen' },
    ...Array.from({ length: 46 }, (_, index) => ({
      id: `tech-${index + 5}`,
      label: `${technicianFirstNames[index % technicianFirstNames.length]} ${technicianLastNames[Math.floor(index / technicianFirstNames.length)]}`,
    })),
  ],
};

const hour = 60 * 60 * 1000;
const fixtureTime = Date.now();

// The larger synthetic snapshot exercises the same pagination path as real data.
export const mockDashboardCalls: readonly DashboardCallRow[] = Array.from({ length: 1286 }, (_, i) => {
  const site = mockSites[i % mockSites.length];
  const typeIndex = Math.floor(i / mockSites.length) % mockReferenceConfiguration.callTypes.length;
  const statusSlot = (i * 37 + Math.floor(i / 100) * 11) % 100;
  const status: CallStatus = statusSlot < 8 ? 'awaiting'
    : statusSlot < 18 ? 'scheduling'
    : statusSlot < 23 ? 'handled'
    : statusSlot < 25 ? 'reopened'
    : 'closed';
  const prioritySlot = (i * 29 + Math.floor(i / 100) * 17) % 100;
  const priority: Priority = prioritySlot < 5 ? 'critical'
    : prioritySlot < 20 ? 'high'
    : prioritySlot < 70 ? 'medium'
    : 'low';
  const technician = mockReferenceConfiguration.technicians[Math.floor(i / 4) % mockReferenceConfiguration.technicians.length];
  const slaHours = Math.max(-(i + 1), (i * 13 + Math.floor(i / 100) * 7) % 144 - 12);
  return {
    id: `call-${i + 1}`,
    number: String(100001 + i),
    openedAt: new Date(fixtureTime - (i + 1) * hour).toISOString(),
    priority,
    slaTarget: i % 7 === 0 ? null : new Date(fixtureTime + slaHours * hour).toISOString(),
    atRisk: i % 7 !== 0 && slaHours >= 0 && slaHours < 12,
    status,
    awaitingSubtype: status === 'awaiting'
      ? mockReferenceConfiguration.awaitingSubtypes[Math.floor(i / 5) % mockReferenceConfiguration.awaitingSubtypes.length]
      : null,
    site: { id: site.id, name: site.name, code: site.code },
    region: site.region,
    customer: site.customer,
    callType: mockReferenceConfiguration.callTypes[typeIndex],
    diagnosis: mockReferenceConfiguration.diagnoses[typeIndex],
    billable: i % 3 === 0,
    technician: i % 4 === 0 ? null : technician,
    scheduledAt: i % 5 === 0 ? null : new Date(fixtureTime + ((i % 21) - 10) * hour).toISOString(),
  };
});
