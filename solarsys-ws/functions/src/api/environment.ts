import { error } from 'firebase-functions/logger';
import { HttpsError } from 'firebase-functions/v2/https';
import { defineString, projectID } from 'firebase-functions/params';
import type { BackendApiFactory } from './api';

export type BackendEnvironment = 'dev' | 'prod' | 'local-sql' | 'local-mock';

export const backendEnvironment = defineString('SOLARSYS_ENVIRONMENT');

type EnvironmentTuple = {
  readonly emulatorRequired: boolean;
  readonly projectId: string;
  readonly apiFactory: () => Promise<BackendApiFactory>;
};

const tuples: Record<BackendEnvironment, EnvironmentTuple> = {
  'local-mock': {
    emulatorRequired: true,
    projectId: 'solarsys-dev',
    apiFactory: async () => (await import('./mock/mock-api.js')).mockApi,
  },
  'local-sql': {
    emulatorRequired: true,
    projectId: 'solarsys-dev',
    apiFactory: async () => (await import('./sql/sql-api.js')).sqlApi,
  },
  dev: {
    emulatorRequired: false,
    projectId: 'solarsys-dev',
    apiFactory: async () => (await import('./sql/sql-api.js')).sqlApi,
  },
  prod: {
    emulatorRequired: false,
    projectId: 'solarsys-prod',
    apiFactory: async () => (await import('./sql/sql-api.js')).sqlApi,
  },
};

function isBackendEnvironment(value: string): value is BackendEnvironment {
  return value === 'local-mock' ||
    value === 'local-sql' ||
    value === 'dev' ||
    value === 'prod';
}

export function resolveBackendEnvironment(): BackendEnvironment {
  const configuredEnvironment = backendEnvironment.value();
  const configuredProjectId = projectID.value();
  const isEmulator = process.env['FUNCTIONS_EMULATOR'] === 'true';

  if (!configuredEnvironment) {
    error('Invalid backend environment configuration', {
      configuredEnvironment: 'unset',
      isEmulator,
      projectId: configuredProjectId,
    });
    throw new HttpsError('failed-precondition', 'Backend environment configuration is invalid');
  }

  if (!isBackendEnvironment(configuredEnvironment)) {
    error('Invalid backend environment configuration', {
      configuredEnvironment,
      isEmulator,
      projectId: configuredProjectId,
    });
    throw new HttpsError('failed-precondition', 'Backend environment configuration is invalid');
  }

  const environment = configuredEnvironment;
  const tuple = tuples[environment];
  if (!tuple ||
      tuple.emulatorRequired !== isEmulator ||
      tuple.projectId !== configuredProjectId) {
    error('Invalid backend environment configuration', {
      configuredEnvironment,
      isEmulator,
      projectId: configuredProjectId,
    });
    throw new HttpsError('failed-precondition', 'Backend environment configuration is invalid');
  }

  return environment;
}

export function importBackendApiFactory(
  environment: BackendEnvironment
): Promise<BackendApiFactory> {
  return tuples[environment].apiFactory();
}
