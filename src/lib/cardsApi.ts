import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { APP_CONFIG } from '../config/app';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { generateCardId } from './ids';
import { validateAndSanitizeCard } from './sanitize';
import { getTemplateById } from '../templates/data';
import type { CardRecord, CardTelemetry, GuestDraft, ParticleKind, SentChannel } from '../types/card';

export async function tryFetchJson<T>(
  url: string,
  init?: RequestInit
): Promise<{ available: true; ok: boolean; status: number; data: T } | { available: false }> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { available: false };
    }
    const data = (await res.json()) as T;
    return { available: true, ok: res.ok, status: res.status, data };
  } catch {
    return { available: false };
  }
}

export async function checkUserIsAdmin(uid: string): Promise<boolean> {
  if (!uid) return false;
  try {
    const snap = await getDoc(doc(db, APP_CONFIG.collections.users, uid));
    return snap.exists() && snap.data()?.isAdmin === true;
  } catch {
    return false;
  }
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const userRef = doc(db, APP_CONFIG.collections.users, user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'User').slice(0, 80);
  const email = (user.email || '').slice(0, 160);
  if (!email) return;

  try {
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        cardsCreated: 0,
        isAdmin: false,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        email,
        lastActiveAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-fatal if user lacks verified token or offline
  }
}

function tsToIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    const sec = Number((value as { seconds: number }).seconds);
    return new Date(sec * 1000).toISOString();
  }
  return null;
}

export function docToCardRecord(id: string, data: Record<string, unknown>): CardRecord {
  return {
    id,
    ownerUid: String(data.ownerUid || ''),
    ownerName: String(data.ownerName || ''),
    ownerEmail: data.ownerEmail ? String(data.ownerEmail) : undefined,
    templateId: String(data.templateId || 'xmas-friend'),
    occasion: (data.occasion as CardRecord['occasion']) || 'friend',
    toName: String(data.toName || ''),
    fromName: String(data.fromName || ''),
    message: String(data.message || ''),
    customTitle: data.customTitle ? String(data.customTitle) : undefined,
    customParticles: data.customParticles ? (String(data.customParticles) as ParticleKind) : undefined,
    customPaletteKey: data.customPaletteKey ? String(data.customPaletteKey) : undefined,
    locale: (data.locale as CardRecord['locale']) || 'en',
    status: (data.status as CardRecord['status']) || 'ready',
    sentVia: (data.sentVia as SentChannel | null) || null,
    sentAt: tsToIso(data.sentAt),
    createdAt: tsToIso(data.createdAt) || new Date().toISOString(),
    updatedAt: tsToIso(data.updatedAt) || new Date().toISOString(),
    viewCount: typeof data.viewCount === 'number' ? data.viewCount : 0,
    firstViewedAt: tsToIso(data.firstViewedAt),
    lastViewedAt: tsToIso(data.lastViewedAt),
    flags: {
      reported: Boolean((data.flags as Record<string, unknown> | undefined)?.reported),
      hidden: Boolean((data.flags as Record<string, unknown> | undefined)?.hidden),
    },
  };
}

async function authHeaders(): Promise<HeadersInit> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('You must sign in with Google to save and share cards.');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function createCardFromDraft(
  draft: Pick<
    GuestDraft,
    'templateId' | 'toName' | 'fromName' | 'message' | 'customTitle' | 'customParticles' | 'customPaletteKey' | 'locale'
  >
): Promise<CardRecord> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google first.');

  const headers = await authHeaders();
  const apiRes = await tryFetchJson<{
    ok?: boolean;
    error?: string;
    cardId?: string;
    sanitized?: {
      templateId: string;
      toName: string;
      fromName: string;
      message: string;
      customTitle?: string;
      customParticles?: ParticleKind;
      customPaletteKey?: string;
      locale: 'en' | 'rw' | 'fr';
    };
  }>('/api/cards/validate', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      templateId: draft.templateId,
      toName: draft.toName,
      fromName: draft.fromName,
      message: draft.message,
      customTitle: draft.customTitle,
      customParticles: draft.customParticles,
      customPaletteKey: draft.customPaletteKey,
      locale: draft.locale,
      mode: 'create',
    }),
  });

  let cardId: string;
  let sanitized: {
    templateId: string;
    toName: string;
    fromName: string;
    message: string;
    customTitle?: string;
    customParticles?: ParticleKind;
    customPaletteKey?: string;
    locale: 'en' | 'rw' | 'fr';
  };

  if (apiRes.available) {
    if (!apiRes.ok || !apiRes.data.ok || !apiRes.data.cardId || !apiRes.data.sanitized) {
      throw new Error(apiRes.data.error || 'Could not validate card.');
    }
    cardId = apiRes.data.cardId;
    sanitized = apiRes.data.sanitized;
  } else {
    const check = validateAndSanitizeCard({
      templateId: draft.templateId,
      toName: draft.toName,
      fromName: draft.fromName,
      message: draft.message,
      customTitle: draft.customTitle,
      customParticles: draft.customParticles,
      customPaletteKey: draft.customPaletteKey,
      locale: draft.locale,
      isVerifiedUser: user.emailVerified,
    });
    if (!check.ok || !check.sanitized) {
      throw new Error(check.error || 'Could not validate card.');
    }
    cardId = generateCardId();
    sanitized = check.sanitized;
  }

  const template = getTemplateById(sanitized.templateId);
  const ownerName = (user.displayName || user.email?.split('@')[0] || sanitized.fromName).slice(0, 80);
  const ownerEmail = (user.email || '').slice(0, 160);

  const cardDoc = {
    id: cardId,
    ownerUid: user.uid,
    ownerName,
    ownerEmail,
    templateId: template.id,
    occasion: template.occasion,
    toName: sanitized.toName,
    fromName: sanitized.fromName,
    message: sanitized.message,
    ...(sanitized.customTitle ? { customTitle: sanitized.customTitle } : {}),
    ...(sanitized.customParticles ? { customParticles: sanitized.customParticles } : {}),
    ...(sanitized.customPaletteKey ? { customPaletteKey: sanitized.customPaletteKey } : {}),
    locale: sanitized.locale,
    status: 'ready',
    sentVia: null,
    sentAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    viewCount: 0,
    firstViewedAt: null,
    lastViewedAt: null,
    flags: { reported: false, hidden: false },
  };

  try {
    await setDoc(doc(db, APP_CONFIG.collections.cards, cardId), cardDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${APP_CONFIG.collections.cards}/${cardId}`);
  }

  try {
    const userRef = doc(db, APP_CONFIG.collections.users, user.uid);
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: ownerName,
        email: ownerEmail,
        cardsCreated: 1,
        isAdmin: false,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    } else {
      const prevCount = Number(existing.data().cardsCreated || 0);
      await updateDoc(userRef, {
        displayName: ownerName,
        email: ownerEmail,
        cardsCreated: prevCount + 1,
        lastActiveAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${APP_CONFIG.collections.users}/${user.uid}`);
  }

  fetch('/api/cards/created', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      cardId,
      templateId: template.id,
      occasion: template.occasion,
      ownerName,
      ownerEmail,
    }),
  }).catch(() => {});

  const nowIso = new Date().toISOString();
  return {
    id: cardId,
    ownerUid: user.uid,
    ownerName,
    ownerEmail,
    templateId: template.id,
    occasion: template.occasion,
    toName: sanitized.toName,
    fromName: sanitized.fromName,
    message: sanitized.message,
    customTitle: sanitized.customTitle,
    customParticles: sanitized.customParticles,
    customPaletteKey: sanitized.customPaletteKey,
    locale: sanitized.locale,
    status: 'ready',
    sentVia: null,
    sentAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    viewCount: 0,
    firstViewedAt: null,
    lastViewedAt: null,
    flags: { reported: false, hidden: false },
  };
}

export async function updateExistingCardText(
  cardId: string,
  updates: {
    templateId: string;
    toName: string;
    fromName: string;
    message: string;
    customTitle?: string;
    customParticles?: ParticleKind;
    customPaletteKey?: string;
    locale: 'en' | 'rw' | 'fr';
  }
): Promise<CardRecord> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google first.');

  const headers = await authHeaders();
  const apiRes = await tryFetchJson<{
    ok?: boolean;
    error?: string;
    sanitized?: {
      templateId: string;
      toName: string;
      fromName: string;
      message: string;
      customTitle?: string;
      customParticles?: ParticleKind;
      customPaletteKey?: string;
      locale: 'en' | 'rw' | 'fr';
    };
  }>('/api/cards/validate', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ...updates,
      mode: 'update',
    }),
  });

  let sanitized: {
    templateId: string;
    toName: string;
    fromName: string;
    message: string;
    customTitle?: string;
    customParticles?: ParticleKind;
    customPaletteKey?: string;
    locale: 'en' | 'rw' | 'fr';
  };

  if (apiRes.available) {
    if (!apiRes.ok || !apiRes.data.ok || !apiRes.data.sanitized) {
      throw new Error(apiRes.data.error || 'Could not validate card updates.');
    }
    sanitized = apiRes.data.sanitized;
  } else {
    const check = validateAndSanitizeCard({
      ...updates,
      isVerifiedUser: user.emailVerified,
    });
    if (!check.ok || !check.sanitized) {
      throw new Error(check.error || 'Could not validate card updates.');
    }
    sanitized = check.sanitized;
  }

  const template = getTemplateById(sanitized.templateId);

  try {
    await updateDoc(doc(db, APP_CONFIG.collections.cards, cardId), {
      templateId: template.id,
      occasion: template.occasion,
      toName: sanitized.toName,
      fromName: sanitized.fromName,
      message: sanitized.message,
      customTitle: sanitized.customTitle || null,
      customParticles: sanitized.customParticles || null,
      customPaletteKey: sanitized.customPaletteKey || null,
      locale: sanitized.locale,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${APP_CONFIG.collections.cards}/${cardId}`);
  }

  const snap = await getDoc(doc(db, APP_CONFIG.collections.cards, cardId));
  if (!snap.exists()) throw new Error('Card not found after update.');
  return docToCardRecord(snap.id, snap.data() as Record<string, unknown>);
}

export async function recordCardSent(cardId: string, channel: SentChannel): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;

  try {
    await updateDoc(doc(db, APP_CONFIG.collections.cards, cardId), {
      sentVia: channel,
      sentAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${APP_CONFIG.collections.cards}/${cardId}`);
  }

  try {
    const headers = await authHeaders();
    await fetch(`/api/cards/${encodeURIComponent(cardId)}/sent`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ channel }),
    });
  } catch {
    // Non-fatal
  }
}

export async function softDeleteCard(cardId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in first.');

  try {
    await updateDoc(doc(db, APP_CONFIG.collections.cards, cardId), {
      status: 'deleted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${APP_CONFIG.collections.cards}/${cardId}`);
  }
}

export async function deleteAllMyCards(): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in first.');

  let docs;
  try {
    const q = query(collection(db, APP_CONFIG.collections.cards), where('ownerUid', '==', user.uid), limit(200));
    docs = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, APP_CONFIG.collections.cards);
  }

  const activeDocs = docs.docs.filter((d) => d.data().status !== 'deleted');
  if (activeDocs.length === 0) return 0;

  const batch = writeBatch(db);
  for (const d of activeDocs) {
    batch.update(d.ref, {
      status: 'deleted',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, APP_CONFIG.collections.cards);
  }
  return activeDocs.length;
}

export async function fetchMyCards(): Promise<CardRecord[]> {
  const user = auth.currentUser;
  if (!user) return [];

  let snapshot;
  try {
    const q = query(collection(db, APP_CONFIG.collections.cards), where('ownerUid', '==', user.uid), limit(100));
    snapshot = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, APP_CONFIG.collections.cards);
  }

  const cards = snapshot.docs
    .map((d) => docToCardRecord(d.id, d.data() as Record<string, unknown>))
    .filter((c) => c.status === 'ready')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (cards.length === 0) return [];

  try {
    const token = await user.getIdToken();
    const ids = cards.map((c) => c.id).join(',');
    const apiRes = await tryFetchJson<{ telemetry?: Record<string, CardTelemetry> }>(
      `/api/cards/telemetry?ids=${encodeURIComponent(ids)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (apiRes.available && apiRes.ok) {
      for (const card of cards) {
        const t = apiRes.data.telemetry?.[card.id];
        if (t) {
          card.viewCount = Math.max(card.viewCount, t.viewCount);
          card.firstViewedAt = t.firstViewedAt || card.firstViewedAt;
          card.lastViewedAt = t.lastViewedAt || card.lastViewedAt;
          card.flags = {
            reported: card.flags.reported || t.reported,
            hidden: card.flags.hidden || t.hidden,
          };
          if (t.sentVia && !card.sentVia) {
            card.sentVia = t.sentVia;
            card.sentAt = t.sentAt || card.sentAt;
          }
        }
      }
    }
  } catch {
    // Graceful fallback to Firestore fields
  }

  return cards;
}

export async function fetchPublicCard(cardId: string): Promise<CardRecord | null> {
  const apiRes = await tryFetchJson<{ ok?: boolean; card?: CardRecord }>(
    `/api/cards/${encodeURIComponent(cardId)}/public`
  );
  if (apiRes.available) {
    if (apiRes.ok && apiRes.data.card) {
      return apiRes.data.card;
    }
    if (apiRes.status === 404) return null;
  }

  try {
    const snap = await getDoc(doc(db, APP_CONFIG.collections.cards, cardId));
    if (!snap.exists()) return null;
    const card = docToCardRecord(snap.id, snap.data() as Record<string, unknown>);
    if (card.status !== 'ready' || card.flags.hidden) return null;
    return card;
  } catch {
    return null;
  }
}
