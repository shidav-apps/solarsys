import type { Model } from '@common-model';
import { computed, effect, inject, resource, signal } from '@angular/core';
import { signalStore, watchState, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { updateState, withDevtools, withMapper } from '@ngrx-toolkit/core';
import { API_SERVICE } from '../../api/api.service';
import { AuthStore } from '../../auth/store/auth.store';
import { presetFilters, todayScheduledRange, type DashboardPreset } from '../dashboard-helpers';
import { emptyDashboardFilters, emptyDateSelections, initialDashboardSlice, type DashboardDateSelections, type DashboardSlice } from './dashboard.slice';
import { appendLoaded, firstPageLoaded, identityChanged, queryChanged } from './dashboard.updaters';
import { buildDashboardGridVm, buildGridRow } from './dashboard.vm-builder';

const PAGE_SIZE = 400;

interface PageParameters {
  readonly identity: string;
  readonly generation: number;
  readonly query: Model.DashboardQuery;
}

interface AppendParameters extends PageParameters {
  readonly continuation: string;
}

export const DashboardStore = signalStore(
  { providedIn: 'root' },
  withState(initialDashboardSlice),
  withDevtools('Dashboard', withMapper<DashboardSlice>(({ rows, ...state }) => ({
    ...state,
    rows: { count: rows.length },
  }))),
  withMethods((store, api = inject(API_SERVICE), auth = inject(AuthStore)) => {
    const identity = computed(() => {
      const session = auth.session();
      return session.status === 'authenticated' ? session.user.uid : null;
    });
    const appendRequest = signal<AppendParameters | undefined>(undefined);
    const firstPage = resource({
      params: (): PageParameters | undefined => {
        const uid = identity();
        return uid && uid === store.identity()
          ? { identity: uid, generation: store.generation(), query: { filters: store.filters(), sort: store.sort() } }
          : undefined;
      },
      loader: async ({ params, abortSignal }) => ({
        ...params,
        page: await api.queryDashboard({ query: params.query, page: { limit: PAGE_SIZE, continuation: null } }, abortSignal),
      }),
    });
    const counts = resource({
      params: () => {
        const uid = identity();
        return uid && uid === store.identity() ? { identity: uid, epoch: store.sessionEpoch() } : undefined;
      },
      loader: async ({ params, abortSignal }) => ({
        ...params,
        counts: await api.getDashboardCounts({ scheduled: todayScheduledRange(new Date()) }, abortSignal),
      }),
    });
    const more = resource({
      params: appendRequest,
      loader: async ({ params, abortSignal }) => ({
        ...params,
        page: await api.queryDashboard({
          query: params.query,
          page: { limit: PAGE_SIZE, continuation: params.continuation },
        }, abortSignal),
      }),
    });

    let previousIdentity: string | null | undefined;
    watchState(auth, ({ session }) => {
      const uid = session.status === 'authenticated' ? session.user.uid : null;
      if (uid === previousIdentity) return;
      previousIdentity = uid;
      appendRequest.set(undefined);
      updateState(store, 'identityChanged', identityChanged(uid));
    });
    effect(() => {
      if (!firstPage.hasValue() || firstPage.status() !== 'resolved') return;
      const result = firstPage.value();
      if (result.identity !== identity() || result.identity !== store.identity() || result.generation !== store.generation()) return;
      updateState(store, 'firstPageLoaded', firstPageLoaded(result.page));
    });
    effect(() => {
      const request = appendRequest();
      if (!request) return;
      if (request.identity !== identity() || request.identity !== store.identity() || request.generation !== store.generation()) return;
      if (more.status() === 'error') {
        console.error('Unable to load additional service calls', more.error());
        updateState(store, 'appendFailed', { appendError: true });
        appendRequest.set(undefined);
      } else if (more.status() === 'resolved' && more.hasValue()) {
        const result = more.value();
        if (result.generation !== request.generation || result.continuation !== request.continuation) return;
        updateState(store, 'appendLoaded', appendLoaded(result.page));
        appendRequest.set(undefined);
      }
    });

    function replaceQuery(filters: Model.DashboardFilters, sort: Model.DashboardSort, dateSelections: DashboardDateSelections): void {
      appendRequest.set(undefined);
      updateState(store, 'queryChanged', queryChanged(filters, sort, dateSelections));
    }

    return {
      counts: computed(() => counts.hasValue() && counts.value().identity === identity() &&
        counts.value().epoch === store.sessionEpoch() ? counts.value().counts : null),
      countsLoading: computed(() => counts.isLoading()),
      countsError: computed(() => counts.status() === 'error'),
      loading: computed(() => firstPage.isLoading() || (identity() !== null && firstPage.status() === 'idle')),
      error: computed(() => firstPage.status() === 'error'),
      appendLoading: computed(() => more.isLoading()),
      setFilters: (filters: Model.DashboardFilters, dateSelections = store.dateSelections()) => replaceQuery(filters, store.sort(), dateSelections),
      clearAll: () => replaceQuery(emptyDashboardFilters, store.sort(), emptyDateSelections),
      toggleStatus(status: Model.CallStatus | null): void {
        const current = store.filters();
        const selected = status === null ? [] : current.statuses.includes(status)
          ? current.statuses.filter((item) => item !== status)
          : [...current.statuses, status];
        replaceQuery({ ...current, statuses: selected }, store.sort(), store.dateSelections());
      },
      applyPreset(preset: DashboardPreset): void {
        const result = presetFilters(preset);
        replaceQuery(result.filters, store.sort(), result.dateSelections);
      },
      setSort(sort: Model.DashboardSort): void {
        if (sort.field !== store.sort().field || sort.direction !== store.sort().direction) {
          replaceQuery(store.filters(), sort, store.dateSelections());
        }
      },
      retry: () => firstPage.reload(),
      retryCounts: () => counts.reload(),
      refresh: () => {
        counts.reload();
        replaceQuery(store.filters(), store.sort(), store.dateSelections());
      },
      loadMore(): void {
        const uid = identity();
        const continuation = store.continuation();
        if (!uid || uid !== store.identity() || !continuation || appendRequest() || firstPage.isLoading()) return;
        updateState(store, 'appendRequested', { appendError: false });
        appendRequest.set({
          identity: uid, generation: store.generation(), continuation,
          query: { filters: store.filters(), sort: store.sort() },
        });
      },
    };
  }),
  withComputed((store) => {
    const rows = computed(() => {
      const now = store.currentTime();
      return store.rows().map((row) => buildGridRow(row, now));
    });
    return {
      hasActiveFilters: computed(() => Object.values(store.filters()).some((value) => Array.isArray(value) ? value.length > 0 : !!value)),
      gridVm: computed(() => buildDashboardGridVm(
        rows(), store.sort(), store.counts(), store.total(), store.loading(), store.error(),
      )),
    };
  }),
  withHooks({
    onInit(store) {
      effect((onCleanup) => {
        if (!store.identity()) return;
        const tick = () => updateState(store, 'clockTicked', { currentTime: Date.now() });
        tick();
        const timer = setInterval(tick, 60_000);
        onCleanup(() => clearInterval(timer));
      });
    },
  }),
);
