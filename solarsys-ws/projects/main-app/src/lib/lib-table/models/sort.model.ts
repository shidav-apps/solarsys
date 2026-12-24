export type ColumnSortDirection = '' | 'asc' | 'desc';

export type SortMode = 'internal' | 'external';

export interface SortDetails {
    readonly column: string;
    readonly direction: ColumnSortDirection;
}