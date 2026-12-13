import { createRemoteJWKSet, jwtVerify } from 'jose';
import { serverFirebaseConfig as firebaseConfig } from './firebaseConfig';
import { APP_CONFIG } from '../src/config/app';

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  isSuperAdminClaim: boolean;
  token: string;
}

export async function verifyFirebaseBearerToken(authHeader: string | undefined): Promise<VerifiedUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
      audience: firebaseConfig.projectId,
    });

    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    const email = typeof payload.email === 'string' ? payload.email : '';
    const emailVerified = payload.email_verified === true;
    const name = typeof payload.name === 'string' ? payload.name : email.split('@')[0] || 'User';
    const isSuperAdminClaim = payload.role === 'superadmin';

    if (!uid) return null;

    return {
      uid,
      email,
      emailVerified,
      name,
      isSuperAdminClaim,
      token,
    };
  } catch {
    return null;
  }
}

export async function checkIsSuperAdmin(user: VerifiedUser | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.isSuperAdminClaim) return true;

  // Check isAdmin boolean field on wishes_users/{uid} via Firestore REST API using caller's verified token
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/${APP_CONFIG.collections.users}/${encodeURIComponent(
      user.uid
    )}?key=${firebaseConfig.apiKey}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    if (!res.ok) return false;
    const doc = (await res.json()) as {
      fields?: { isAdmin?: { booleanValue?: boolean } };
    };
    return doc.fields?.isAdmin?.booleanValue === true;
  } catch {
    return false;
  }
}
