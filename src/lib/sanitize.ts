import { APP_CONFIG } from '../config/app';
import type { ParticleKind } from '../types/card';

const BLOCKED_WORDS = [
  'viagra',
  'cialis',
  'crypto giveaway',
  'free bitcoin',
  'casino bonus',
  'porn',
  'xxx',
];

const URL_PATTERN = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;

const VALID_PARTICLES: ParticleKind[] = [
  'confetti',
  'snow',
  'gold-sparkles',
  'fireworks',
  'sun-motes',
  'rising-stars',
  'petals',
];

export function stripControlChars(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');
}

export function sanitizePlainText(input: string, maxLength: number, allowNewlines = false): string {
  if (typeof input !== 'string') return '';
  let cleaned = stripControlChars(input);
  if (!allowNewlines) {
    cleaned = cleaned.replace(/[\r\n]+/g, ' ');
  } else {
    cleaned = cleaned.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  }
  return cleaned.trim().slice(0, maxLength);
}

export function containsBlockedContent(text: string): boolean {
  const lower = text.toLowerCase();
  return BLOCKED_WORDS.some((word) => lower.includes(word));
}

export function containsUrl(text: string): boolean {
  URL_PATTERN.lastIndex = 0;
  return URL_PATTERN.test(text);
}

export interface CardValidationInput {
  templateId: string;
  toName: string;
  fromName: string;
  message: string;
  customTitle?: string;
  customParticles?: string;
  customPaletteKey?: string;
  locale?: string;
  isVerifiedUser?: boolean;
}

export interface CardValidationResult {
  ok: boolean;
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
}

export function validateAndSanitizeCard(input: CardValidationInput): CardValidationResult {
  const templateId = sanitizePlainText(input.templateId || '', 40, false);
  const toName = sanitizePlainText(input.toName || '', APP_CONFIG.limits.toNameMax, false);
  const fromName = sanitizePlainText(input.fromName || '', APP_CONFIG.limits.fromNameMax, false);
  let message = sanitizePlainText(input.message || '', APP_CONFIG.limits.messageMax, true);
  const customTitle = sanitizePlainText(input.customTitle || '', 60, false);
  const rawPaletteKey = sanitizePlainText(input.customPaletteKey || '', 32, false);

  if (!templateId || !/^[a-z0-9-]+$/.test(templateId)) {
    return { ok: false, error: 'Please choose a valid card design.' };
  }
  if (!toName) {
    return { ok: false, error: 'Please write who this card is for.' };
  }
  if (!fromName) {
    return { ok: false, error: 'Please write who this card is from.' };
  }
  if (!message) {
    return { ok: false, error: 'Please write a short message inside the card.' };
  }

  const combined = `${toName} ${fromName} ${customTitle} ${message}`;
  if (containsBlockedContent(combined)) {
    return { ok: false, error: 'This message contains blocked spam or inappropriate terms.' };
  }

  if (!input.isVerifiedUser && (containsUrl(message) || containsUrl(customTitle))) {
    message = message.replace(URL_PATTERN, '').replace(/\s{2,}/g, ' ').trim();
    if (!message) {
      return { ok: false, error: 'Links are not allowed inside greeting messages.' };
    }
    return {
      ok: false,
      error: 'Links are not allowed inside greeting messages. Please remove the URL and try again.',
    };
  }

  const locale: 'en' | 'rw' | 'fr' =
    input.locale === 'rw' || input.locale === 'fr' ? input.locale : 'en';

  const customParticles = VALID_PARTICLES.includes(input.customParticles as ParticleKind)
    ? (input.customParticles as ParticleKind)
    : undefined;

  const customPaletteKey =
    rawPaletteKey && /^[a-z0-9-]+$/.test(rawPaletteKey) ? rawPaletteKey : undefined;

  return {
    ok: true,
    sanitized: {
      templateId,
      toName,
      fromName,
      message,
      ...(customTitle ? { customTitle } : {}),
      ...(customParticles ? { customParticles } : {}),
      ...(customPaletteKey ? { customPaletteKey } : {}),
      locale,
    },
  };
}
