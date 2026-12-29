import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const scriptPath = fileURLToPath(import.meta.url);
const workspaceRoot = path.resolve(path.dirname(scriptPath), '..');

const [alias, expectedProjectId, expectedEnvironment] = process.argv.slice(2);
const allowedTuples = new Set([
  'dev|solarsys-dev|dev',
  'prod|solarsys-prod|prod',
]);

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!alias || !expectedProjectId || !expectedEnvironment) {
  fail('Expected arguments: <alias> <projectId> <environment>');
}

if (!allowedTuples.has(`${alias}|${expectedProjectId}|${expectedEnvironment}`)) {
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
    .filter((entry) => entry?.key === 'SOLARSYS_ENVIRONMENT');
}

async function main() {
  const aliasProject = await readFirebaseAliasProject();
  if (aliasProject !== expectedProjectId) {
    fail(`Alias "${alias}" maps to "${aliasProject}", expected "${expectedProjectId}".`);
  }

  const envFilePath = path.join(workspaceRoot, 'functions', `.env.${alias}`);
  const envFileRaw = await readFile(envFilePath, 'utf8');
  const environmentEntries = parseEnvironmentEntries(envFileRaw);

  if (environmentEntries.length !== 1) {
    fail(`Expected exactly one SOLARSYS_ENVIRONMENT entry in functions/.env.${alias}.`);
  }

  const [{ value }] = environmentEntries;
  if (value !== expectedEnvironment) {
    fail(
      `functions/.env.${alias} SOLARSYS_ENVIRONMENT is "${value}", expected "${expectedEnvironment}".`,
    );
  }

  if (value === 'local-mock' || value === 'local-sql') {
    fail(`functions/.env.${alias} cannot use local environment value "${value}".`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
