import type { GuestDraft, Locale } from '../types/card';
import { getTemplateById } from '../templates/data';

const DRAFTS_KEY = 'agaseke_wishes_drafts_v1';
const ACTIVE_DRAFT_KEY = 'agaseke_wishes_active_draft_v1';
const THEME_KEY = 'agaseke_wishes_theme_v1';

export function createNewDraft(templateId?: string, prefillTo?: string): GuestDraft {
  const tpl = getTemplateById(templateId);
  return {
    draftId: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    templateId: tpl.id,
    toName: prefillTo ? prefillTo.slice(0, 60) : '',
    fromName: '',
    message: tpl.messages[0] || '',
    locale: tpl.locale,
    updatedAt: Date.now(),
  };
}

export function loadDrafts(): GuestDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((d) => d && typeof d.draftId === 'string' && typeof d.templateId === 'string');
  } catch {
    return [];
  }
}

export function saveDraft(draft: GuestDraft): GuestDraft[] {
  if (typeof window === 'undefined') return [];
  const drafts = loadDrafts();
  const next = [draft, ...drafts.filter((d) => d.draftId !== draft.draftId)].slice(0, 20);
  try {
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
    window.localStorage.setItem(ACTIVE_DRAFT_KEY, draft.draftId);
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function removeDraft(draftId: string): GuestDraft[] {
  if (typeof window === 'undefined') return [];
  const next = loadDrafts().filter((d) => d.draftId !== draftId);
  try {
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
    const active = window.localStorage.getItem(ACTIVE_DRAFT_KEY);
    if (active === draftId) {
      window.localStorage.removeItem(ACTIVE_DRAFT_KEY);
    }
  } catch {
    // Ignore
  }
  return next;
}

export function getActiveDraftId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(ACTIVE_DRAFT_KEY);
  } catch {
    return null;
  }
}

export function setActiveDraftId(draftId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_DRAFT_KEY, draftId);
  } catch {
    // Ignore
  }
}

export function clearAllDrafts(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DRAFTS_KEY);
    window.localStorage.removeItem(ACTIVE_DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export type ThemePreference = 'system' | 'light' | 'dark';

export function getThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
    return 'system';
  } catch {
    return 'system';
  }
}

export function setThemePreference(pref: ThemePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, pref);
  } catch {
    // Ignore
  }
}

export function getPreferredLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = window.localStorage.getItem('agaseke_wishes_locale_v1');
    if (stored === 'en' || stored === 'rw' || stored === 'fr') return stored;
  } catch {
    // Ignore
  }
  return 'en';
}

export function setPreferredLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('agaseke_wishes_locale_v1', locale);
  } catch {
    // Ignore
  }
}
