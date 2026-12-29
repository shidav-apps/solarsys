import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const scriptPath = fileURLToPath(import.meta.url);
const workspaceRoot = path.resolve(path.dirname(scriptPath), '..');

const [alias, expectedProjectId, expectedEnvironment] = process.argv.slice(2);
const allowedTuples = {
  'dev|solarsys-dev|dev': {
    SOLARSYS_ENVIRONMENT: 'dev',
    SOLARSYS_SQL_INSTANCE: 'solarsys-dev:me-west1:solarsydev',
    SOLARSYS_SQL_DATABASE: 'OradSolar',
    SOLARSYS_SQL_USER: 'sqlserver',
    SOLARSYS_RUNTIME_SERVICE_ACCOUNT: 'solarsys-functions@solarsys-dev.iam.gserviceaccount.com',
  },
  'prod|solarsys-prod|prod': {
    SOLARSYS_ENVIRONMENT: 'prod',
    SOLARSYS_SQL_INSTANCE: 'solarsys-prod:me-west1:solarsysprod',
    SOLARSYS_SQL_DATABASE: 'OradSolar',
    SOLARSYS_SQL_USER: 'sqlserver',
    SOLARSYS_RUNTIME_SERVICE_ACCOUNT: 'solarsys-functions@solarsys-prod.iam.gserviceaccount.com',
  },
};

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!alias || !expectedProjectId || !expectedEnvironment) {
  fail('Expected arguments: <alias> <projectId> <environment>');
}

const expected = allowedTuples[`${alias}|${expectedProjectId}|${expectedEnvironment}`];
if (!expected) {
  fail('Unsupported deployment tuple.');
}

async function readFirebaseAliasProject() {
  const firebasercPath = path.join(workspaceRoot, '.firebaserc');
  const firebasercRaw = await readFile(firebasercPath, 'utf8');
  const firebaserc = JSON.parse(firebasercRaw);
  const project = firebaserc?.projects?.[alias];

  if (typeof project !== 'string' || project.length === 0) {
    fail(`Firebase alias "${alias}" is missing in .firebaserc.`);
  }

  return project;
}

function parseEnvironmentEntries(envFileRaw) {
  return envFileRaw
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => {
      const equals = line.indexOf('=');
      if (equals < 1) return null;
      return {
        key: line.slice(0, equals).trim(),
        value: line.slice(equals + 1).trim(),
      };
    })
    .filter(Boolean);
}

async function main() {
  const aliasProject = await readFirebaseAliasProject();
  if (aliasProject !== expectedProjectId) {
    fail(`Alias "${alias}" maps to "${aliasProject}", expected "${expectedProjectId}".`);
  }

  const envFilePath = path.join(workspaceRoot, 'functions', `.env.${alias}`);
  const envFileRaw = await readFile(envFilePath, 'utf8');
  const entries = parseEnvironmentEntries(envFileRaw);
  for (const [key, expectedValue] of Object.entries(expected)) {
    const matches = entries.filter((entry) => entry.key === key);
    if (matches.length !== 1 || matches[0].value !== expectedValue) {
      fail(`Expected exactly one approved ${key} value in functions/.env.${alias}.`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
