import type { PartialStateUpdater } from '@ngrx/signals';
import type { MetadataSlice } from './metadata.slice';

export function identityChanged(uid: string | null): PartialStateUpdater<MetadataSlice> {
  return () => ({
    metadata: null,
    _owner: uid === null ? null : { uid },
  });
}

export function metadataLoaded(
  owner: NonNullable<MetadataSlice['_owner']>,
  metadata: NonNullable<MetadataSlice['metadata']>,
): PartialStateUpdater<MetadataSlice> {
  // A new owner object distinguishes a new session for the same user.
  return (state) => state._owner === owner ? { metadata } : {};
}
