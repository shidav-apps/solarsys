import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const allowedAliases = new Set(['local-mock', 'local-sql']);
const alias = process.argv[2];

if (!allowedAliases.has(alias)) {
  console.error('Usage: node scripts/start-local-backend.mjs <local-mock|local-sql>');
  process.exit(1);
}

const scriptPath = fileURLToPath(import.meta.url);
const workspaceRoot = path.resolve(path.dirname(scriptPath), '..');
const isWindows = process.platform === 'win32';
const concurrentlyEntrypoint = path.join(
  workspaceRoot,
  'node_modules',
  'concurrently',
  'dist',
  'bin',
  'index.js',
);
function runShellCommand(command, options = {}) {
  return new Promise((resolve) => {
    const child = isWindows
      ? spawn(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', command], {
        cwd: workspaceRoot,
        stdio: 'inherit',
      })
      : spawn('sh', ['-lc', command], {
        cwd: workspaceRoot,
        stdio: 'inherit',
      });

    if (options.forwardSignals) {
      let shuttingDown = false;
      const forwardSignal = (signal) => {
        if (shuttingDown) return;
        shuttingDown = true;
        child.kill(signal);
      };

      process.on('SIGINT', () => forwardSignal('SIGINT'));
      process.on('SIGTERM', () => forwardSignal('SIGTERM'));
    }

    child.on('exit', (code, signal) => {
      if (typeof code === 'number') {
        resolve(code);
        return;
      }

      if (signal) {
        resolve(1);
        return;
      }

      resolve(1);
    });

    child.on('error', (error) => {
      console.error(error);
      resolve(1);
    });
  });
}

async function main() {
  if (alias === 'local-sql') {
    const require = createRequire(path.join(workspaceRoot, 'functions', 'package.json'));
    const { SecretManagerServiceClient } = require('@google-cloud/secret-manager');
    const client = new SecretManagerServiceClient();
    try {
      const credentials = await client.auth.getClient();
      const token = await credentials.getAccessToken();
      if (!token.token) throw new Error('Empty access token');
    } catch {
      console.error('Usable Application Default Credentials are required for local SQL. Run gcloud auth application-default login and retry.');
      process.exitCode = 1;
      return;
    } finally {
      await client.close();
    }
  }
  const killExitCode = await runShellCommand('npm run kill');
  if (killExitCode !== 0) process.exit(killExitCode);

  const buildExitCode = await runShellCommand('npm --prefix functions run build');
  if (buildExitCode !== 0) process.exit(buildExitCode);

  const emulatorCommand =
    `firebase emulators:start --only auth,functions,storage --project ${alias} ` +
    '--inspect-functions --import emulator-data --export-on-exit emulator-data';
  const seedCommand =
    'wait-on tcp:127.0.0.1:9099 tcp:127.0.0.1:5001 tcp:127.0.0.1:9199 && ' +
    'cross-env FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 ' +
    'FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 GCLOUD_PROJECT=solarsys-dev ' +
    'npm --prefix functions run seed:emulators';
  const emulatorExitCode = await new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [concurrentlyEntrypoint, '--kill-others-on-fail', emulatorCommand, seedCommand],
      { cwd: workspaceRoot, stdio: 'inherit', shell: false },
    );

    let shuttingDown = false;
    const forwardSignal = (signal) => {
      if (shuttingDown) return;
      shuttingDown = true;
      child.kill(signal);
    };

    process.on('SIGINT', () => forwardSignal('SIGINT'));
    process.on('SIGTERM', () => forwardSignal('SIGTERM'));

    child.on('exit', (code, signal) => {
      if (typeof code === 'number') {
        resolve(code);
        return;
      }

      if (signal) {
        resolve(1);
        return;
      }

      resolve(1);
    });

    child.on('error', (error) => {
      console.error(error);
      resolve(1);
    });
  });

  process.exit(emulatorExitCode);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
