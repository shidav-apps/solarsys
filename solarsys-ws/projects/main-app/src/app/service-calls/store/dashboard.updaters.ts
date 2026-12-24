import type { PartialStateUpdater } from '@ngrx/signals';
import type { DashboardFilters, DashboardPage, DashboardSort } from '../../api/models/dashboard';
import { initialDashboardSlice, type DashboardDateSelection, type DashboardSlice } from './dashboard.slice';

export function identityChanged(identity: string | null): PartialStateUpdater<DashboardSlice> {
  return (state) => ({
    ...initialDashboardSlice,
    identity,
    currentTime: state.currentTime,
    generation: state.generation + 1,
    sessionEpoch: state.sessionEpoch + 1,
  });
}

export function queryChanged(
  filters: DashboardFilters,
  sort: DashboardSort,
  dateSelection: DashboardDateSelection | null,
): PartialStateUpdater<DashboardSlice> {
  return (state) => ({
    filters, sort, dateSelection,
    generation: state.generation + 1,
    rows: [], total: 0, continuation: null, appendError: false,
  });
}

export function firstPageLoaded(page: DashboardPage): PartialStateUpdater<DashboardSlice> {
  return () => ({ rows: page.rows, total: page.total, continuation: page.continuation, appendError: false });
}

export function appendLoaded(page: DashboardPage): PartialStateUpdater<DashboardSlice> {
  return (state) => ({
    rows: [...state.rows, ...page.rows],
    total: page.total,
    continuation: page.continuation,
    appendError: false,
  });
}
