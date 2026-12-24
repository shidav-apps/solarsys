import { TemplateRef } from "@angular/core";
import { HeaderTemplateContext } from "../models/template-context.model";
import { ColumnWidthVm } from './column-width.vm';
import { ColumnSortDirection } from "../models/sort.model";

export interface ColumnVm {
    readonly id: string;
    readonly header: string;
    readonly template: TemplateRef<HeaderTemplateContext>;
    readonly sortDirection: ColumnSortDirection;
    readonly sortable: boolean;
    readonly width: ColumnWidthVm;
}