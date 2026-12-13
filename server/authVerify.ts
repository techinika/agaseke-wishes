import { createRemoteJWKSet, jwtVerify } from 'jose';
import firebaseConfig from '../firebase-applet-config.json';
import { SUPERADMIN_BOOTSTRAP_EMAIL } from '../src/config/app';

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

function getAllowedAdminEmails(): Set<string> {
  const raw = process.env.SUPERADMIN_EMAILS || SUPERADMIN_BOOTSTRAP_EMAIL;
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function checkIsSuperAdmin(user: VerifiedUser | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.isSuperAdminClaim) return true;
  if (user.email && getAllowedAdminEmails().has(user.email.toLowerCase())) {
    return true;
  }

  // Fallback: check admins/{uid} in Firestore REST API using caller's verified token
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/admins/${encodeURIComponent(
      user.uid
    )}?key=${firebaseConfig.apiKey}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}
