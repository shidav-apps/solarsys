import { Connector, IpAddressTypes } from '@google-cloud/cloud-sql-connector';
import { EventEmitter } from 'node:events';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';
import { error } from 'firebase-functions/logger';
import { defineString } from 'firebase-functions/params';
import { HttpsError } from 'firebase-functions/v2/https';
import { Kysely, MssqlDialect } from 'kysely';
import * as Tarn from 'tarn';
import * as Tedious from 'tedious';
import { resolveBackendEnvironment } from '../environment';
import type { SqlDatabase } from './db-schema';

const instance = defineString('SOLARSYS_SQL_INSTANCE');
const database = defineString('SOLARSYS_SQL_DATABASE');
const user = defineString('SOLARSYS_SQL_USER');
const serviceAccount = defineString('SOLARSYS_RUNTIME_SERVICE_ACCOUNT');

interface Resources {
  readonly db: Kysely<SqlDatabase>;
  readonly connector: Connector;
}

class SafeConnection extends Tedious.Connection {
  override emit(event: string | symbol, ...args: unknown[]): boolean {
    if (event === 'error') {
      // Kysely logs these events; do not expose raw driver errors.
      const cause = args[0];
      const code = typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : undefined;
      const sanitized = Object.assign(new Error('SQL connection error'), {
        code: code === 'ESOCKET' || code === 'ETIMEOUT' || code === 'ETIMEDOUT' ? code : 'SQL_ERROR',
      });
      return super.emit(event, sanitized);
    }
    return EventEmitter.prototype.emit.call(this, event, ...args);
  }
}

let initialization: Promise<Resources> | undefined;
let shutdown: Promise<void> | undefined;
let shutdownHookRegistered = false;

function configuration() {
  const environment = resolveBackendEnvironment();
  const project = environment === 'prod' ? 'solarsys-prod' : 'solarsys-dev';
  const expectedInstance = environment === 'prod'
    ? 'solarsys-prod:me-west1:solarsysprod'
    : 'solarsys-dev:me-west1:solarsydev';
  const values = {
    instance: instance.value(),
    database: database.value(),
    user: user.value(),
    serviceAccount: serviceAccount.value(),
  };
  if (environment === 'local-mock' || values.instance !== expectedInstance ||
      values.database !== 'OradSolar' || values.user !== 'sqlserver' ||
      values.serviceAccount !== `solarsys-functions@${project}.iam.gserviceaccount.com`) {
    error('Invalid SQL configuration');
    throw new HttpsError('failed-precondition', 'SQL configuration is invalid');
  }
  return { ...values, project };
}

export function sqlFailure(cause: unknown, stage: 'secret' | 'connection' | 'query'): HttpsError {
  if (cause instanceof HttpsError) return cause;
  const code = typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : undefined;
  const number = typeof cause === 'object' && cause !== null && 'number' in cause ? cause.number : undefined;
  const timeout = cause instanceof Tarn.TimeoutError || code === 'ETIMEOUT' || code === 'ETIMEDOUT' ||
    (cause instanceof Error && cause.name === 'TimeoutError');
  const permission = code === 7 || code === 403 || code === 'PERMISSION_DENIED' || number === 229;
  const connection = code === 'ESOCKET' || code === 'ECONNCLOSED' ||
    code === 'ECONNRESET' || code === 'ELOGIN';
  const category = timeout ? 'timeout' : permission ? 'permission' : connection ? 'connection' : stage;
  error(`SQL ${category} failure`);
  return timeout
    ? new HttpsError('deadline-exceeded', 'Database request timed out')
    : new HttpsError('internal', 'Unable to complete request');
}

async function initialize(): Promise<Resources> {
  const config = configuration();
  const secrets = new SecretManagerServiceClient();
  let connector: Connector | undefined;
  let stage: 'secret' | 'connection' = 'secret';
  try {
    let password: string;
    try {
      const [version] = await secrets.accessSecretVersion({
        name: `projects/${config.project}/secrets/SOLARSYS_SQL_PASSWORD/versions/latest`,
      });
      const payload = version.payload?.data;
      const value = typeof payload === 'string' ? payload : payload?.toString('utf8');
      if (!value) throw new Error('Empty secret payload');
      password = value;
    } finally {
      await secrets.close();
    }
    stage = 'connection';
    connector = new Connector();
    const options = await connector.getTediousOptions({
      instanceConnectionName: config.instance,
      ipType: IpAddressTypes.PUBLIC,
    });
    const db = new Kysely<SqlDatabase>({
      dialect: new MssqlDialect({
        tarn: {
          ...Tarn,
          options: { min: 0, max: 2, acquireTimeoutMillis: 15000, idleTimeoutMillis: 30000 },
        },
        tedious: {
          ...Tedious,
          connectionFactory: () => new SafeConnection({
            server: '0.0.0.0',
            authentication: { type: 'default', options: { userName: config.user, password } },
            options: {
              ...options,
              port: 9999,
              database: config.database,
              connectTimeout: 10000,
              requestTimeout: 20000,
            },
          }),
        },
      }),
    });
    return { db, connector };
  } catch (cause) {
    connector?.close();
    throw sqlFailure(cause, stage);
  }
}

export function getSqlDatabase(): Promise<Resources> {
  if (shutdown) return shutdown.then(() => getSqlDatabase());
  if (!initialization) {
    if (!shutdownHookRegistered) {
      shutdownHookRegistered = true;
      process.once('SIGTERM', () => {
        void closeSqlDatabase().then(
          () => process.exit(0),
          () => {
            error('SQL shutdown failure');
            process.exit(1);
          },
        );
      });
    }
    const pending = initialize().catch((cause: unknown) => {
      if (initialization === pending) initialization = undefined;
      throw cause;
    });
    initialization = pending;
  }
  return initialization;
}

export function closeSqlDatabase(): Promise<void> {
  if (shutdown) return shutdown;
  const pending = initialization;
  if (!pending) return Promise.resolve();
  shutdown = (async () => {
    try {
      const resources = await pending;
      try {
        await resources.db.destroy();
      } finally {
        resources.connector.close();
      }
    } finally {
      if (initialization === pending) initialization = undefined;
      shutdown = undefined;
    }
  })();
  return shutdown;
}
