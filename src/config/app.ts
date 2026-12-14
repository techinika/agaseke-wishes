// Keep the seasonal word in this file and the home hero headline only.
// Never place it in routes, URLs, database fields, or code identifiers.
const envDomain =
  (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_APP_DOMAIN : undefined) ||
  (typeof process !== 'undefined' ? process.env.VITE_APP_DOMAIN : undefined);

const envMainSiteUrl =
  (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_MAIN_SITE_URL : undefined) ||
  (typeof process !== 'undefined' ? process.env.VITE_MAIN_SITE_URL : undefined);

const envFeatureGifts =
  (typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_FEATURE_CARD_GIFTS
    : undefined) ||
  (typeof process !== 'undefined' ? process.env.FEATURE_CARD_GIFTS || process.env.VITE_FEATURE_CARD_GIFTS : undefined);

export const APP_CONFIG = {
  appName: 'Agaseke Festive Wishes',
  shortBrand: 'AGASEKE',
  domain: envDomain || 'wishes.agaseke.me',
  mainSiteUrl: envMainSiteUrl || 'https://agaseke.me',
  mainSiteUtmQuery: 'utm_source=wishes&utm_medium=card&utm_campaign=2026-season',
  featureCardGifts: envFeatureGifts === 'true',
  collections: {
    cards: 'wishes_cards',
    users: 'wishes_users',
    reports: 'wishes_reports',
    test: 'wishes_test',
  },
  rateLimits: {
    cardsPerDay: 30,
    cardsPerWeek: 100,
    opensPerCardPerHour: 15,
    guestValidationsPerHour: 60,
  },
  limits: {
    toNameMax: 60,
    fromNameMax: 60,
    messageMax: 600,
  },
} as const;

export function getAgasekeUrl(path = ''): string {
  const base = APP_CONFIG.mainSiteUrl.replace(/\/$/, '');
  const cleanPath = path ? (path.startsWith('/') ? path : `/${path}`) : '';
  return `${base}${cleanPath}?${APP_CONFIG.mainSiteUtmQuery}`;
}
