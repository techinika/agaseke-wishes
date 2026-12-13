/**
 * One-off administrative script to grant the `role: "superadmin"` custom claim
 * (and fallback marker doc in admins/{uid}) to a Firebase Auth user by email.
 *
 * Uses a Google service account JSON file via GOOGLE_APPLICATION_CREDENTIALS
 * and standard Firebase Auth / Firestore REST APIs (no extra SDK dependency).
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json npx tsx scripts/grant-superadmin.ts user@example.com
 */
import fs from 'fs';
import { importPKCS8, SignJWT } from 'jose';
import firebaseConfig from '../firebase-applet-config.json';

interface ServiceAccount {
  client_email: string;
  private_key: string;
  project_id?: string;
}

async function getAccessToken(sa: ServiceAccount): Promise<string> {
  const key = await importPKCS8(sa.private_key, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({
    scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/identitytoolkit',
  })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(`Failed to exchange service account JWT: ${JSON.stringify(tokenJson)}`);
  }
  return tokenJson.access_token;
}

async function main() {
  const email = process.argv[2];
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!email || !credPath) {
    console.error(
      'Usage: GOOGLE_APPLICATION_CREDENTIALS=/path/to/sa.json npx tsx scripts/grant-superadmin.ts <user-email>'
    );
    process.exit(1);
  }

  const sa = JSON.parse(fs.readFileSync(credPath, 'utf8')) as ServiceAccount;
  const projectId = sa.project_id || firebaseConfig.projectId;
  const accessToken = await getAccessToken(sa);

  // 1. Lookup user by email
  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: [email] }),
    }
  );
  const lookupData = (await lookupRes.json()) as { users?: { localId: string; customAttributes?: string }[] };
  const user = lookupData.users?.[0];
  if (!user) {
    throw new Error(`No Firebase user found with email ${email}`);
  }

  const existingClaims = user.customAttributes ? JSON.parse(user.customAttributes) : {};
  const nextClaims = { ...existingClaims, role: 'superadmin' };

  // 2. Set custom claim role: "superadmin"
  const updateRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:update`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        localId: user.localId,
        customAttributes: JSON.stringify(nextClaims),
      }),
    }
  );
  if (!updateRes.ok) {
    throw new Error(`Failed to set custom claim: ${await updateRes.text()}`);
  }

  // 3. Write fallback marker doc admins/{uid}
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const docUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/admins/${user.localId}`;
  await fetch(docUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        uid: { stringValue: user.localId },
        role: { stringValue: 'superadmin' },
        createdAt: { timestampValue: new Date().toISOString() },
      },
    }),
  });

  console.log(`Granted superadmin role to ${email} (uid=${user.localId}). Sign out and back in to refresh token.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
