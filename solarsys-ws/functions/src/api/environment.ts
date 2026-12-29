import { error } from 'firebase-functions/logger';
import { HttpsError } from 'firebase-functions/v2/https';
import { defineString, projectID } from 'firebase-functions/params';

export type BackendEnvironment = 'dev' | 'prod' | 'local-sql' | 'local-mock';

export const backendEnvironment = defineString('SOLARSYS_ENVIRONMENT');

type EnvironmentTuple = {
  readonly emulatorRequired: boolean;
  readonly projectId: string;
};

const tuples: Record<BackendEnvironment, EnvironmentTuple> = {
  'local-mock': { emulatorRequired: true, projectId: 'solarsys-dev' },
  'local-sql': { emulatorRequired: true, projectId: 'solarsys-dev' },
  dev: { emulatorRequired: false, projectId: 'solarsys-dev' },
  prod: { emulatorRequired: false, projectId: 'solarsys-prod' },
};

function parseBackendEnvironment(value: string): BackendEnvironment | null {
  if (value === 'local-mock' || value === 'local-sql' || value === 'dev' || value === 'prod') {
    return value;
  }
  return null;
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

  const parsedEnvironment = parseBackendEnvironment(configuredEnvironment);
  if (parsedEnvironment === null) {
    error('Invalid backend environment configuration', {
      configuredEnvironment,
      isEmulator,
      projectId: configuredProjectId,
    });
    throw new HttpsError('failed-precondition', 'Backend environment configuration is invalid');
  }

  const environment: BackendEnvironment = parsedEnvironment;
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
