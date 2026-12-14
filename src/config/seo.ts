import { APP_CONFIG } from './app';
import { TEMPLATES } from '../templates/data';

export interface RouteSeoMeta {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  canonicalPath: string;
  isNotFound?: boolean;
  breadcrumbName?: string;
}

const DEFAULT_BASE_URL = `https://${APP_CONFIG.domain}`;

export const PUBLIC_INDEXABLE_ROUTES: RouteSeoMeta[] = [
  {
    title: 'Agaseke Wishes — Send Free 3D Greeting Cards',
    description:
      'Send free 3D greeting cards for birthdays, weddings, family love, holidays, and everyday wishes. Customize the title, colors, and confetti, then share a private envelope link.',
    robots: 'index, follow',
    canonicalPath: '/',
    breadcrumbName: 'Home',
  },
  {
    title: 'Create a 3D Greeting Card — Agaseke Wishes',
    description:
      'Choose a birthday, wedding, love, family, or festive design in English or Kinyarwanda, customize the cover title, colors, and confetti, and share a private 3D card link.',
    robots: 'index, follow',
    canonicalPath: '/new',
    breadcrumbName: 'Make a card',
  },
  {
    title: 'Terms & Privacy — Agaseke Wishes',
    description:
      'Learn how Agaseke Wishes protects your private 3D greeting cards, recipient links, and Google sign-in data with zero public feeds.',
    robots: 'index, follow',
    canonicalPath: '/privacy',
    breadcrumbName: 'Terms & Privacy',
  },
];

export function getSeoForPath(pathname: string, search = ''): RouteSeoMeta {
  const clean = pathname !== '/' && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname || '/';

  if (clean === '/' || clean === '/index.html') {
    return PUBLIC_INDEXABLE_ROUTES[0];
  }
  if (clean === '/new') {
    const params = new URLSearchParams(search);
    const tplId = params.get('template');
    const tpl = tplId ? TEMPLATES.find((item) => item.id === tplId) : undefined;
    if (tpl) {
      return {
        title: `Customize ${tpl.name} Card — Agaseke Wishes`,
        description: `Personalize the "${tpl.frontTitle}" 3D greeting card with your own title, colors, confetti, and message, then share a private link.`,
        robots: 'index, follow',
        canonicalPath: '/new',
        breadcrumbName: tpl.name,
      };
    }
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

  return {
    title: 'Page Not Found — Agaseke Wishes',
    description: 'This page could not be found. Browse festive templates or create your own 3D greeting card.',
    robots: 'noindex, nofollow',
    canonicalPath: '/',
    isNotFound: true,
  };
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

function upsertRouteBreadcrumb(origin: string, meta: RouteSeoMeta): void {
  const existing = document.getElementById('route-breadcrumb-jsonld');
  if (meta.robots !== 'index, follow' || !meta.breadcrumbName || meta.canonicalPath === '/') {
    existing?.remove();
    return;
  }

  const script = existing || document.createElement('script');
  script.id = 'route-breadcrumb-jsonld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${origin}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: meta.breadcrumbName,
        item: `${origin}${meta.canonicalPath}`,
      },
    ],
  });
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function applyRouteSeo(pathname: string, search = ''): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const meta = getSeoForPath(pathname, search);
  const origin = window.location.origin || DEFAULT_BASE_URL;
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  const ogImageUrl = `${origin}/og-cover.png`;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', meta.robots);
  upsertCanonical(canonicalUrl);

  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', APP_CONFIG.appName);
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('property', 'og:image', ogImageUrl);

  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertMetaTag('name', 'twitter:image', ogImageUrl);

  upsertRouteBreadcrumb(origin, meta);
}
