/**
 * One-off administrative script to grant the `role: "superadmin"` custom claim
 * (and set isAdmin: true in wishes_users/{uid}) to a Firebase Auth user by email.
 *
 * Uses FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, and FIREBASE_PROJECT_ID
 * from environment variables (or .env) with standard Firebase REST APIs.
 *
 * Usage:
 *   npx tsx scripts/grant-superadmin.ts user@example.com
 */
import 'dotenv/config';
import { importPKCS8, SignJWT } from 'jose';
import { serverFirebaseConfig as firebaseConfig } from '../server/firebaseConfig';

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
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim();
  if (!email || !clientEmail || !privateKey) {
    console.error(
      'Missing user email or service account env vars (FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY).\nUsage: npx tsx scripts/grant-superadmin.ts <user-email>'
    );
    process.exit(1);
  }

  const sa: ServiceAccount = {
    client_email: clientEmail,
    private_key: privateKey,
    project_id: firebaseConfig.projectId,
  };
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

  // 3. Set isAdmin: true on wishes_users/{uid}
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const docUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/wishes_users/${user.localId}?updateMask.fieldPaths=uid&updateMask.fieldPaths=email&updateMask.fieldPaths=isAdmin&updateMask.fieldPaths=lastActiveAt`;
  await fetch(docUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        uid: { stringValue: user.localId },
        email: { stringValue: email },
        isAdmin: { booleanValue: true },
        lastActiveAt: { timestampValue: new Date().toISOString() },
      },
    }),
  });

  console.log(`Granted admin access (isAdmin=true) to ${email} (uid=${user.localId}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
