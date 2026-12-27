import type { FilterDraft } from './filter.slice';

export function hasInvalidDates(draft: FilterDraft | null): boolean {
  return draft?.kind === 'date' && !!draft.from && !!draft.to && draft.from > draft.to;
}

export function draftText(draft: FilterDraft | null): string {
  return draft?.kind === 'text' ? draft.text : '';
}

export function draftDate(draft: FilterDraft | null, which: 'from' | 'to'): string {
  return draft?.kind === 'date' ? draft[which] : '';
}
