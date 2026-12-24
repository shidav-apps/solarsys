import { Component, computed, inject } from '@angular/core';
import { LibButton } from '../../lib/button';
import { LibIcon, type IconName } from '../../lib/icon';
import type { CallStatus } from '../api/models/dashboard';
import { statuses, type DashboardPreset } from './dashboard-helpers';
import { FilterBar } from './filters/filter-bar.component';
import { DashboardGrid } from './grid/dashboard-grid.component';
import { DashboardStore } from './store/dashboard.store';

interface SummaryCard {
  readonly id: DashboardPreset;
  readonly label: string;
  readonly description: string;
  readonly count: number | null;
  readonly icon: IconName;
}

@Component({
  selector: 'sol-service-calls-dashboard',
  imports: [LibButton, LibIcon, FilterBar, DashboardGrid],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class Dashboard {
  protected readonly store = inject(DashboardStore);
  protected readonly statuses = statuses;
  protected readonly cards = computed<readonly SummaryCard[]>(() => {
    const counts = this.store.counts();
    return [
      { id: 'active', label: 'קריאות פעילות', description: 'ממתינות, בתיאום או לאחר טיפול', count: counts?.active ?? null, icon: 'list' },
      { id: 'sla', label: 'חריגה מ־SLA / בסיכון', description: 'קריאות בחריגה או בסיכון', count: counts?.slaBreachedOrAtRisk ?? null, icon: 'alert-circle' },
      { id: 'unassigned', label: 'ללא טכנאי', description: 'ממתינות או בתיאום', count: counts?.unassigned ?? null, icon: 'user' },
      { id: 'today', label: 'מתוכננות להיום', description: 'בסטטוס תיאום', count: counts?.scheduledToday ?? null, icon: 'calendar' },
      { id: 'handled', label: 'טופלו וממתינות לסגירה', description: 'נדרשת בדיקה', count: counts?.handled ?? null, icon: 'check' },
    ];
  });
  protected readonly allStatusesSelected = computed(() => this.store.filters().statuses.length === 0);

  protected statusSelected(status: CallStatus): boolean {
    return this.store.filters().statuses.includes(status);
  }
}
