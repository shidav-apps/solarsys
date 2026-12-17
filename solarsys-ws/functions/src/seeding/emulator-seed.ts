import { getApps, initializeApp } from 'firebase-admin/app';
import { CreateRequest, FirebaseAuthError, getAuth } from 'firebase-admin/auth';
import { emulatorUsers } from './emulator-users';

const emulatorProjectId = 'solarsys-dev';

function assertEmulatorEnvironment(): void {
  const requiredVariables = [
    'FIREBASE_AUTH_EMULATOR_HOST',
    'FIREBASE_STORAGE_EMULATOR_HOST',
  ] as const;
  const missingVariables = requiredVariables.filter((name) => !process.env[name]);

  if (missingVariables.length > 0) {
    throw new Error(
      `Refusing to seed outside Firebase emulators. Missing: ${missingVariables.join(', ')}`,
    );
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error('Refusing to seed while GOOGLE_APPLICATION_CREDENTIALS is set.');
  }

  if (process.env.GCLOUD_PROJECT !== emulatorProjectId) {
    throw new Error(`Refusing to seed unexpected project: ${process.env.GCLOUD_PROJECT ?? 'unset'}`);
  }
}

async function seedAuthUser(user: CreateRequest): Promise<void> {
  if (!user.email) {
    throw new Error('Every emulator Auth seed user must have an email.');
  }

  const auth = getAuth();

  try {
    await auth.getUserByEmail(user.email);
    console.log(`Auth seed already exists: ${user.email}`);
  } catch (error: unknown) {
    if (!(error instanceof FirebaseAuthError) || error.code !== 'auth/user-not-found') {
      throw error;
    }

    await auth.createUser(user);
    console.log(`Created Auth seed: ${user.email}`);
  }
}

async function main(): Promise<void> {
  assertEmulatorEnvironment();

  if (getApps().length === 0) {
    initializeApp({ projectId: emulatorProjectId });
  }

  for (const user of emulatorUsers) {
    await seedAuthUser(user);
  }
}

main().catch((error: unknown) => {
  console.error('Emulator seeding failed.', error);
  process.exitCode = 1;
});
