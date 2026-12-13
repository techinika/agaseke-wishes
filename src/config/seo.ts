import { APP_CONFIG } from './app';

export interface RouteSeoMeta {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  canonicalPath: string;
}

const DEFAULT_BASE_URL = `https://${APP_CONFIG.domain}`;

export const PUBLIC_INDEXABLE_ROUTES: RouteSeoMeta[] = [
  {
    title: 'Agaseke Wishes — Send Free 3D Greeting Cards',
    description:
      'Pick a card, customize the title, colors, and confetti, and send a private 3D envelope link to friends, family, and loved ones.',
    robots: 'index, follow',
    canonicalPath: '/',
  },
  {
    title: 'Create a 3D Greeting Card — Agaseke Wishes',
    description:
      'Choose a festive design in English or Kinyarwanda, customize the cover title, colors, and confetti, and share a private 3D card link.',
    robots: 'index, follow',
    canonicalPath: '/new',
  },
  {
    title: 'Terms & Privacy — Agaseke Wishes',
    description:
      'Learn how Agaseke Wishes protects your private 3D greeting cards, recipient links, and Google sign-in data with zero public feeds.',
    robots: 'index, follow',
    canonicalPath: '/privacy',
  },
];

export function getSeoForPath(pathname: string): RouteSeoMeta {
  const clean = pathname !== '/' && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname || '/';

  if (clean === '/new') {
    return PUBLIC_INDEXABLE_ROUTES[1];
  }
  if (clean === '/privacy') {
    return PUBLIC_INDEXABLE_ROUTES[2];
  }
  if (clean === '/my-cards') {
    return {
      title: 'My Cards — Agaseke Wishes',
      description: 'View, edit, and share the festive 3D greeting cards you created on Agaseke Wishes.',
      robots: 'noindex, nofollow',
      canonicalPath: '/my-cards',
    };
  }
  if (clean === '/admin') {
    return {
      title: 'Agaseke Wishes — Send Free 3D Greeting Cards',
      description: PUBLIC_INDEXABLE_ROUTES[0].description,
      robots: 'noindex, nofollow',
      canonicalPath: '/admin',
    };
  }
  if (clean.startsWith('/c/')) {
    return {
      title: 'A festive card for you — Agaseke Wishes',
      description: 'Someone sent you a private 3D festive greeting card. Tap to open the envelope.',
      robots: 'noindex, nofollow',
      canonicalPath: clean,
    };
  }

  return PUBLIC_INDEXABLE_ROUTES[0];
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyRouteSeo(pathname: string): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const meta = getSeoForPath(pathname);
  const origin = window.location.origin || DEFAULT_BASE_URL;
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  const ogImageUrl = `${origin}/og-cover.png`;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', meta.robots);
  upsertCanonical(canonicalUrl);

  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('property', 'og:image', ogImageUrl);

  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertMetaTag('name', 'twitter:image', ogImageUrl);
}
