import type { Api } from '@common-model';

export interface MetadataSlice {
  readonly metadata: Api.GetApplicationMetadataResponse | null;
  readonly _owner: { readonly uid: string } | null;
}

export const initialMetadataSlice: MetadataSlice = {
  metadata: null,
  _owner: null,
};
