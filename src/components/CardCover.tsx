import type { CardTemplate, TemplatePalette } from '../types/card';
import { TemplateArtSvg } from '../templates/TemplateArt';

interface CardCoverProps {
  template: CardTemplate;
  toName?: string;
  customTitle?: string;
  paletteOverride?: TemplatePalette;
  compact?: boolean;
  className?: string;
}

export function CardCover({
  template,
  toName,
  customTitle,
  paletteOverride,
  compact = false,
  className = '',
}: CardCoverProps) {
  const palette = paletteOverride || template.palette;
  const displayTitle = (customTitle && customTitle.trim()) || template.frontTitle;

  return (
    <div
      className={`relative overflow-hidden select-none flex flex-col justify-between ${className}`}
      style={{
        background: `linear-gradient(155deg, ${palette.bg1} 0%, ${palette.bg2} 100%)`,
        color: palette.ink,
      }}
    >
      {/* Subtle geometric framing border inside the card cover */}
      <div
        className="pointer-events-none absolute inset-2.5 rounded-xl border"
        style={{ borderColor: `${palette.ink}28` }}
      />

      {/* Top subtle ornament */}
      <div className={compact ? 'pt-3 px-3 text-center' : 'pt-6 px-6 text-center'}>
        {template.frontSub ? (
          <p
            className={`${compact ? 'text-[9px]' : 'text-xs'} tracking-wide opacity-85`}
            style={{ color: palette.accent }}
          >
            {template.frontSub}
          </p>
        ) : (
          <div className="h-2" />
        )}
      </div>

      {/* Inline SVG Art */}
      <div className={`mx-auto flex items-center justify-center ${compact ? 'w-20 h-16' : 'w-44 h-36'}`}>
        <TemplateArtSvg art={template.art} palette={palette} />
      </div>

      {/* Front Cover Title + Recipient tag */}
      <div className={compact ? 'pb-3 px-2.5 text-center' : 'pb-6 px-5 text-center'}>
        <h3
          className={`leading-tight break-words ${
            template.titleFont === 'script'
              ? compact
                ? 'font-script text-base'
                : 'font-script text-3xl sm:text-4xl'
              : compact
              ? 'font-serif font-semibold text-xs'
              : 'font-serif font-semibold text-2xl sm:text-3xl'
          }`}
          style={{ fontFamily: template.titleFont === 'script' ? 'var(--font-script)' : 'var(--font-serif)' }}
        >
          {displayTitle}
        </h3>

        {toName && !compact && (
          <p className="mt-2 text-xs tracking-wide opacity-85 truncate">
            For {toName}
          </p>
        )}
      </div>
    </div>
  );
}
