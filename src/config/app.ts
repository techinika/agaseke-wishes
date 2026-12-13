// Keep the seasonal word in this file and the home hero headline only.
// Never place it in routes, URLs, database fields, or code identifiers.
export const APP_CONFIG = {
  appName: 'Agaseke Festive Wishes',
  shortBrand: 'AGASEKE',
  domain: 'wishes.agaseke.me',
  mainSiteUrl: 'https://agaseke.me',
  mainSiteUtmQuery: 'utm_source=wishes&utm_medium=card&utm_campaign=2026-season',
  featureCardGifts: false,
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

export const SUPERADMIN_BOOTSTRAP_EMAIL = 'agasekeforcreators@gmail.com';
