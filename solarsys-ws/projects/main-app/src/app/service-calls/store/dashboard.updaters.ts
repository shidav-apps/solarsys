import type { Api, Model } from '@common-model';
import type { PartialStateUpdater } from '@ngrx/signals';
import { initialDashboardSlice, type DashboardDateSelections, type DashboardSlice } from './dashboard.slice';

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
  filters: Model.DashboardFilters,
  sort: Model.DashboardSort,
  dateSelections: DashboardDateSelections,
): PartialStateUpdater<DashboardSlice> {
  return (state) => ({
    filters, sort, dateSelections,
    generation: state.generation + 1,
    rows: [], total: 0, continuation: null, appendError: false,
  });
}

export function firstPageLoaded(page: Api.QueryDashboardResponse): PartialStateUpdater<DashboardSlice> {
  return () => ({ rows: page.rows, total: page.total, continuation: page.continuation, appendError: false });
}

export function appendLoaded(page: Api.QueryDashboardResponse): PartialStateUpdater<DashboardSlice> {
  return (state) => ({
    rows: [...state.rows, ...page.rows],
    total: page.total,
    continuation: page.continuation,
    appendError: false,
  });
}
