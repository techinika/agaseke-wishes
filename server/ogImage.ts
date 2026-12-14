import { Resvg } from '@resvg/resvg-js';
import { getTemplateById, resolvePalette } from '../src/templates/data';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ogCache = new Map<string, Buffer>();

export function renderCardOgPng(params: {
  cardId: string;
  templateId: string;
  toName: string;
  fromName: string;
  customTitle?: string;
  customPaletteKey?: string;
}): Buffer {
  const cacheKey = `${params.cardId}:${params.templateId}:${params.toName}:${params.fromName}:${params.customTitle || ''}:${params.customPaletteKey || ''}`;
  const cached = ogCache.get(cacheKey);
  if (cached) return cached;

  const template = getTemplateById(params.templateId);
  const palette = resolvePalette(template, params.customPaletteKey);
  const safeTo = escapeXml(params.toName.slice(0, 36) || 'You');
  const safeFrom = escapeXml(params.fromName.slice(0, 36) || 'A friend');
  const safeTitle = escapeXml((params.customTitle && params.customTitle.trim()) || template.frontTitle);

  // Never include the private message in the OG preview image
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${palette.bg1}" />
        <stop offset="100%" stop-color="${palette.bg2}" />
      </linearGradient>
    </defs>

    <rect width="1200" height="630" fill="url(#bg)" />
    <rect x="36" y="36" width="1128" height="558" rx="28" fill="none" stroke="${palette.ink}" stroke-opacity="0.22" stroke-width="2" />

    <!-- Stylized Sealed Envelope Centerpiece -->
    <g transform="translate(340, 125)">
      <rect x="0" y="0" width="520" height="330" rx="24" fill="${palette.envelope}" stroke="${palette.ink}" stroke-opacity="0.28" stroke-width="2.5" />
      <path d="M0,24 Q0,0 24,0 L496,0 Q520,0 520,24 L274,175 Q260,185 246,175 Z" fill="${palette.envelopeFlap}" />
      <circle cx="260" cy="152" r="24" fill="${palette.accent}" />
      <circle cx="260" cy="152" r="18" fill="none" stroke="${palette.envelopeFlap}" stroke-opacity="0.45" stroke-width="2" />
      <path d="M260 140 L263 149 L272 152 L263 155 L260 164 L257 155 L248 152 L257 149 Z" fill="${palette.envelopeFlap}" fill-opacity="0.75" />
      <text x="260" y="255" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="44" fill="${palette.ink}">For ${safeTo}</text>
      <rect x="215" y="280" width="90" height="5" rx="2.5" fill="${palette.accent}" />
    </g>

    <!-- Bottom Caption -->
    <text x="600" y="515" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="28" fill="${palette.ink}">
      ${safeTitle} · Sent by ${safeFrom}
    </text>
    <text x="600" y="555" text-anchor="middle" font-family="sans-serif" font-size="20" fill="${palette.accent}">
      Tap to open your 3D card on wishes.agaseke.me
    </text>

    <!-- Typographic Agaseke Wishes Mark -->
    <text x="64" y="90" font-family="Georgia, serif" font-weight="700" font-size="24" fill="${palette.ink}">Agaseke Wishes</text>
  </svg>`;

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
  });
  const pngData = resvg.render();
  const buffer = Buffer.from(pngData.asPng());

  if (ogCache.size > 150) {
    const firstKey = ogCache.keys().next().value;
    if (firstKey) ogCache.delete(firstKey);
  }
  ogCache.set(cacheKey, buffer);
  return buffer;
}
