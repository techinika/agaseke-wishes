import { ArrowLeft } from 'lucide-react';
import { getAgasekeUrl } from '../config/app';
import { TemplateArtSvg } from '../templates/TemplateArt';
import type { CardTemplate, TemplatePalette } from '../types/card';

interface CardBackProps {
  template: CardTemplate;
  toName?: string;
  fromName?: string;
  paletteOverride?: TemplatePalette;
  onFlipToInside?: () => void;
  compact?: boolean;
  className?: string;
}

export function CardBack({
  template,
  toName,
  fromName,
  paletteOverride,
  onFlipToInside,
  compact = false,
  className = '',
}: CardBackProps) {
  const palette = paletteOverride || template.palette;
  const currentYear = new Date().getFullYear();

  const keepsakeHeading =
    template.occasion === 'birthday'
      ? template.locale === 'rw'
        ? 'Isabukuru Nziza'
        : 'Celebrate Today'
      : template.occasion === 'wedding'
      ? 'Forever & Always'
      : template.occasion === 'love'
      ? 'With All My Love'
      : template.occasion === 'thanks'
      ? template.locale === 'rw'
        ? 'Murakoze Cyane'
        : 'With Gratitude'
      : template.occasion === 'peace'
      ? 'Peace & Light'
      : template.occasion === 'family'
      ? 'Family & Love'
      : 'Warm Wishes';

  return (
    <div
      className={`relative overflow-hidden select-none flex flex-col justify-between ${className}`}
      style={{
        background: `linear-gradient(155deg, ${palette.bg2} 0%, ${palette.bg1} 100%)`,
        color: palette.ink,
      }}
    >
      {/* Subtle keepsake border */}
      <div
        className="pointer-events-none absolute inset-2.5 rounded-xl border"
        style={{ borderColor: `${palette.ink}24` }}
      />

      {/* Top return control (interactive view only) */}
      <div className={compact ? 'pt-3 px-3 flex justify-start' : 'relative z-10 pt-5 px-5 flex items-center justify-between'}>
        {onFlipToInside ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFlipToInside();
            }}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-black/20 hover:bg-black/35 text-xs font-medium inline-flex items-center gap-1 transition-colors"
            style={{ color: palette.ink }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Message</span>
          </button>
        ) : (
          <span />
        )}
        {!compact && (
          <span className="text-[11px] tracking-widest uppercase opacity-65 tabular-nums">{currentYear}</span>
        )}
      </div>

      {/* Center keepsake emblem & dedication */}
      <div className={`relative z-10 flex flex-col items-center text-center ${compact ? 'px-3' : 'px-6'}`}>
        <div className={compact ? 'w-14 h-12 opacity-90' : 'w-28 h-24 opacity-95'}>
          <TemplateArtSvg art={template.art} palette={palette} />
        </div>

        <p
          className={compact ? 'mt-2 text-sm leading-tight' : 'mt-3 text-3xl leading-tight'}
          style={{ fontFamily: 'var(--font-script)', color: palette.accent }}
        >
          {keepsakeHeading}
        </p>

        {!compact && (toName || fromName) && (
          <p className="mt-1.5 text-xs opacity-80 truncate max-w-full">
            {toName ? `For ${toName}` : ''}
            {toName && fromName ? ' · ' : ''}
            {fromName ? `From ${fromName}` : ''}
          </p>
        )}
      </div>

      {/* Bottom colophon: Made by Agaseke */}
      <div className={`relative z-10 text-center ${compact ? 'pb-3 px-3' : 'pb-5 px-5'}`}>
        <a
          href={getAgasekeUrl()}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`inline-block opacity-85 hover:opacity-100 transition-opacity ${
            compact ? 'text-[10px]' : 'text-xs'
          }`}
          style={{ color: palette.ink }}
        >
          Made by <span className="font-semibold underline underline-offset-2">Agaseke</span>
        </a>
      </div>
    </div>
  );
}
