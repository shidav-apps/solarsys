import type { Model } from '@common-model';

export interface GetApplicationMetadataResponse {
  readonly sites: readonly Model.Site[];
  readonly callTypes: readonly Model.ReferenceOption[];
  readonly diagnoses: readonly Model.Diagnosis[];
  readonly customerReports: readonly Model.ReferenceOption[];
  readonly quickChoices: readonly string[];
  readonly awaitingSubtypes: readonly Model.ReferenceOption[];
  readonly technicians: readonly Model.ReferenceOption[];
}
