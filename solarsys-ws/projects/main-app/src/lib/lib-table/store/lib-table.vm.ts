import { LibTableKeyType } from '../models/lib-table-values.model';
import { LibTableSelectionMode } from './lib-table.slice';
import { ColumnVm } from '../view-models/column.vm';
import { RowVm } from '../view-models/row.vm';

export interface TableVm {
  readonly columns: ColumnVm[];
  readonly rows: RowVm[];
  readonly selectedKey: LibTableKeyType | null;
  readonly selectionMode: LibTableSelectionMode;
  readonly sortable: boolean;
}
