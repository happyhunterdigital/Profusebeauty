// scripts/grantAdmin.ts
//
// Grants the `admin` custom claim to an existing Firebase Auth user so they can
// sign in to the Content Studio at /admin.
//
// USAGE:
//   npm run grant:admin -- owner@profusebeauty.co.za
//
// Requires serviceAccountKey.json (same key used by the reseed scripts).

import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
  ? resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS)
  : resolve(__dirname, '../serviceAccountKey.json');

const email = process.argv[2];
if (!email) {
  console.error('Usage: npm run grant:admin -- user@example.com');
  process.exit(1);
}

let serviceAccount: any;
try {
  serviceAccount = JSON.parse(readFileSync(keyPath, 'utf-8'));
} catch {
  console.error(`Could not read service account key at: ${keyPath}`);
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

async function main() {
  const user = await admin.auth().getUserByEmail(email);
  const claims = { ...(user.customClaims || {}), admin: true };
  await admin.auth().setCustomUserClaims(user.uid, claims);
  console.log(`✓ Granted admin to ${email} (uid ${user.uid}).`);
  console.log('  The user must sign out and back in for the new claim to take effect.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
