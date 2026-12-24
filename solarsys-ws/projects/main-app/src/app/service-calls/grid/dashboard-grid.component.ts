import { Component, afterRenderEffect, inject, viewChild } from '@angular/core';
import { LibButton } from '../../../lib/button';
import { LibIcon } from '../../../lib/icon';
import { LibTableColumnDefinition, LibTableComponent, LibTableModule, SortDetails } from '../../../lib/lib-table';
import type { DashboardSort } from '../../api/models/dashboard';
import { DashboardStore } from '../store/dashboard.store';
import type { GridRow } from '../store/dashboard.vm';

const columnToField: Readonly<Record<string, DashboardSort['field'] | undefined>> = {
  call: 'openedAt', priority: 'priority', sla: 'slaTarget', status: 'status',
  site: 'site', type: 'callType', scheduled: 'scheduledAt',
};
@Component({
  selector: 'sol-dashboard-grid',
  imports: [LibButton, LibIcon, LibTableModule],
  templateUrl: './dashboard-grid.component.html',
  styleUrl: './dashboard-grid.component.scss',
})
export class DashboardGrid {
  protected readonly store = inject(DashboardStore);
  private readonly table = viewChild(LibTableComponent);
  protected readonly trackById = (row: GridRow): string => row.id;
  protected readonly columns: LibTableColumnDefinition<GridRow>[] = [
    { id: 'call', header: 'קריאה', value: (row) => row.opened, width: { basis: 110, grow: 1 } },
    { id: 'priority', header: 'עדיפות', value: (row) => row.priorityLabel, width: 90 },
    { id: 'sla', header: 'SLA', value: (row) => row.sla, width: { basis: 140, grow: 1 } },
    { id: 'status', header: 'סטטוס', value: (row) => row.status, width: { basis: 130, grow: 1 } },
    { id: 'site', header: 'אתר', value: (row) => row.site, width: { basis: 140, grow: 2 } },
    { id: 'customer', header: 'לקוח', width: { basis: 115, grow: 1 } },
    { id: 'type', header: 'סוג / אבחנה', value: (row) => row.callType, width: { basis: 145, grow: 2 } },
    { id: 'technician', header: 'טכנאי', width: { basis: 100, grow: 1 } },
    { id: 'scheduled', header: 'מועד', value: (row) => row.scheduled, width: { basis: 110, grow: 1 } },
  ];

  constructor() {
    let lastGeneration = -1;
    afterRenderEffect(() => {
      const generation = this.store.generation();
      const table = this.table();
      if (table && generation !== lastGeneration) {
        lastGeneration = generation;
        table.virtualViewport().scrollToIndex(0);
      }
    });
  }

  protected sortChanged(sort: SortDetails): void {
    const field = columnToField[sort.column];
    if (field && (sort.direction === 'asc' || sort.direction === 'desc')) {
      this.store.setSort({ field, direction: sort.direction });
    }
  }
}
