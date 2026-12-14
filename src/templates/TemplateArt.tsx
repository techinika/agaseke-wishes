import type { TemplateArt, TemplatePalette } from '../types/card';

interface TemplateArtProps {
  art: TemplateArt;
  palette: TemplatePalette;
  className?: string;
}

export function TemplateArtSvg({ art, palette, className = 'w-full h-full' }: TemplateArtProps) {
  const { accent, ink } = palette;

  switch (art) {
    case 'laurel-crest':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="90" r="56" stroke={accent} strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="100" cy="90" r="42" fill={ink} fillOpacity="0.08" stroke={accent} strokeWidth="2" />
          {/* Left laurel branch */}
          <path d="M96 138 Q62 122 58 76 Q60 54 78 40" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          {[
            { cx: 68, cy: 122, r: -30 },
            { cx: 56, cy: 102, r: -15 },
            { cx: 55, cy: 80, r: 10 },
            { cx: 64, cy: 60, r: 30 },
          ].map((leaf, i) => (
            <ellipse
              key={`l-${i}`}
              cx={leaf.cx}
              cy={leaf.cy}
              rx="10"
              ry="5"
              transform={`rotate(${leaf.r} ${leaf.cx} ${leaf.cy})`}
              fill={accent}
            />
          ))}
          {/* Right laurel branch */}
          <path d="M104 138 Q138 122 142 76 Q140 54 122 40" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          {[
            { cx: 132, cy: 122, r: 30 },
            { cx: 144, cy: 102, r: 15 },
            { cx: 145, cy: 80, r: -10 },
            { cx: 136, cy: 60, r: -30 },
          ].map((leaf, i) => (
            <ellipse
              key={`r-${i}`}
              cx={leaf.cx}
              cy={leaf.cy}
              rx="10"
              ry="5"
              transform={`rotate(${leaf.r} ${leaf.cx} ${leaf.cy})`}
              fill={accent}
            />
          ))}
          {/* Ribbon & center emblem */}
          <path d="M84 140 L100 132 L116 140 L110 154 L100 146 L90 154 Z" fill={ink} fillOpacity="0.9" />
          <circle cx="100" cy="86" r="14" fill={accent} />
          <circle cx="100" cy="86" r="6" fill={ink} />
        </svg>
      );

    case 'agaseke-basket':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="94" r="56" fill={accent} fillOpacity="0.1" />
          {/* Conical lid */}
          <path d="M100 22 L124 72 H76 Z" fill={accent} fillOpacity="0.92" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M100 22 L100 72" stroke={ink} strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="100" cy="20" r="4.5" fill={ink} />
          {/* Basket rim */}
          <rect x="54" y="72" width="92" height="10" rx="5" fill={ink} fillOpacity="0.9" />
          {/* Woven basket body */}
          <path
            d="M58 82 Q56 128 76 150 H124 Q144 128 142 82 Z"
            fill={ink}
            fillOpacity="0.16"
            stroke={accent}
            strokeWidth="2.5"
          />
          {/* Geometric Imigongo zigzag band */}
          <path
            d="M64 102 L76 92 L88 102 L100 92 L112 102 L124 92 L136 102"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M68 124 L84 114 L100 124 L116 114 L132 124"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Base ring */}
          <rect x="74" y="148" width="52" height="8" rx="4" fill={accent} />
        </svg>
      );

    case 'floral-bouquet':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          {/* Stems & leaves */}
          <path d="M100 154 L84 94 M100 154 L100 78 M100 154 L116 96" stroke={ink} strokeOpacity="0.7" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="66" cy="112" rx="16" ry="7" transform="rotate(-35 66 112)" fill={ink} fillOpacity="0.3" stroke={accent} strokeWidth="1.5" />
          <ellipse cx="134" cy="112" rx="16" ry="7" transform="rotate(35 134 112)" fill={ink} fillOpacity="0.3" stroke={accent} strokeWidth="1.5" />
          {/* Left blossom */}
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse key={`b1-${deg}`} cx="70" cy="78" rx="6" ry="12" transform={`rotate(${deg} 70 86)`} fill={ink} fillOpacity="0.86" />
          ))}
          <circle cx="70" cy="86" r="6" fill={accent} />
          {/* Right blossom */}
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse key={`b2-${deg}`} cx="130" cy="78" rx="6" ry="12" transform={`rotate(${deg} 130 86)`} fill={ink} fillOpacity="0.86" />
          ))}
          <circle cx="130" cy="86" r="6" fill={accent} />
          {/* Center hero blossom */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse key={`b3-${deg}`} cx="100" cy="52" rx="7" ry="14" transform={`rotate(${deg} 100 66)`} fill={accent} />
          ))}
          <circle cx="100" cy="66" r="8" fill={ink} />
          {/* Ribbon bow */}
          <path d="M100 134 C84 124 72 132 82 142 Z" fill={accent} />
          <path d="M100 134 C116 124 128 132 118 142 Z" fill={accent} />
          <circle cx="100" cy="136" r="5" fill={ink} />
        </svg>
      );

    case 'celebration-ribbons':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          {/* Confetti arc */}
          <path d="M40 128 Q100 40 160 128" stroke={accent} strokeOpacity="0.32" strokeWidth="2" strokeDasharray="5 5" />
          {/* Ribbons */}
          <path d="M48 54 C62 42 70 68 84 56" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <path d="M116 56 C130 44 138 70 152 58" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          <path d="M58 132 C74 118 82 144 98 130" stroke={ink} strokeOpacity="0.85" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M106 130 C122 116 130 142 146 128" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
          {/* Raised celebration arch & badge */}
          <rect x="76" y="72" width="48" height="44" rx="24" fill={ink} fillOpacity="0.14" stroke={accent} strokeWidth="3" />
          <circle cx="100" cy="94" r="10" fill={accent} />
          {/* Crisp geometric confetti pieces */}
          <rect x="44" y="92" width="10" height="6" rx="2" transform="rotate(-25 44 92)" fill={accent} />
          <rect x="148" y="88" width="10" height="6" rx="2" transform="rotate(28 148 88)" fill={ink} />
          <circle cx="100" cy="40" r="5" fill={accent} />
          <circle cx="78" cy="48" r="3" fill={ink} />
          <circle cx="122" cy="48" r="3" fill={ink} />
        </svg>
      );

    case 'tree':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          {/* Star topper with glow */}
          <circle cx="100" cy="22" r="14" fill="#FFD400" fillOpacity="0.18" />
          <path d="M100 10 L103.5 19 L113 22 L103.5 25 L100 34 L96.5 25 L87 22 L96.5 19 Z" fill="#FFD400" />
          {/* Layered evergreen boughs */}
          <path d="M100 30 L138 72 H62 Z" fill="#1E7B59" stroke={ink} strokeOpacity="0.25" strokeWidth="1.5" />
          <path d="M100 54 L148 106 H52 Z" fill="#18684A" stroke={ink} strokeOpacity="0.25" strokeWidth="1.5" />
          <path d="M100 80 L160 146 H40 Z" fill="#13563D" stroke={ink} strokeOpacity="0.25" strokeWidth="1.5" />
          {/* Garland ribbons */}
          <path d="M74 66 Q100 78 126 66" stroke="#FFD400" strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
          <path d="M62 100 Q100 116 138 100" stroke="#FFD400" strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
          <path d="M50 134 Q100 152 150 134" stroke="#FFD400" strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
          {/* Trunk & gifts */}
          <rect x="90" y="146" width="20" height="20" rx="3" fill="#7A4B2A" />
          <rect x="52" y="150" width="22" height="16" rx="3" fill={accent} />
          <line x1="63" y1="150" x2="63" y2="166" stroke="#FFD400" strokeWidth="2.5" />
          <rect x="128" y="152" width="20" height="14" rx="3" fill="#FFD400" />
          <line x1="138" y1="152" x2="138" y2="166" stroke={accent} strokeWidth="2.5" />
          {/* Ornaments */}
          <circle cx="92" cy="56" r="4.5" fill={accent} />
          <circle cx="114" cy="86" r="5" fill="#FFD400" />
          <circle cx="80" cy="94" r="4.5" fill={ink} />
          <circle cx="122" cy="126" r="5" fill={accent} />
          <circle cx="72" cy="128" r="4.5" fill="#FFD400" />
          <circle cx="99" cy="116" r="4" fill={ink} />
          {/* Ambient stars */}
          <circle cx="38" cy="44" r="2" fill={ink} fillOpacity="0.65" />
          <circle cx="162" cy="50" r="2.5" fill="#FFD400" fillOpacity="0.75" />
          <circle cx="168" cy="106" r="2" fill={ink} fillOpacity="0.5" />
        </svg>
      );

    case 'star-house':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="38" r="26" fill={accent} fillOpacity="0.14" />
          <circle cx="100" cy="38" r="18" stroke={accent} strokeOpacity="0.4" strokeDasharray="3 4" />
          <path d="M100 12 L106 32 L126 38 L106 44 L100 64 L94 44 L74 38 L94 32 Z" fill={accent} />
          <path d="M46 112 L100 72 L154 112 V160 H46 Z" fill={ink} fillOpacity="0.14" stroke={ink} strokeWidth="2" />
          <path d="M36 114 L100 66 L164 114" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="88" y="122" width="24" height="38" rx="12" fill={accent} fillOpacity="0.92" />
          <circle cx="106" cy="142" r="2" fill={ink} />
          <rect x="57" y="120" width="20" height="20" rx="3" fill={ink} fillOpacity="0.82" />
          <line x1="67" y1="120" x2="67" y2="140" stroke={accent} strokeWidth="1.5" />
          <rect x="123" y="120" width="20" height="20" rx="3" fill={ink} fillOpacity="0.82" />
          <line x1="133" y1="120" x2="133" y2="140" stroke={accent} strokeWidth="1.5" />
          <circle cx="42" cy="54" r="2" fill={ink} fillOpacity="0.6" />
          <circle cx="160" cy="60" r="2.5" fill={accent} fillOpacity="0.7" />
        </svg>
      );

    case 'ornament-hearts':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <line x1="100" y1="4" x2="100" y2="46" stroke={accent} strokeWidth="2.5" />
          <path d="M100 44 C88 34 74 38 82 48 Z" fill={accent} />
          <path d="M100 44 C112 34 126 38 118 48 Z" fill={accent} />
          <rect x="90" y="46" width="20" height="10" rx="3" fill={accent} />
          <circle cx="100" cy="108" r="52" fill={ink} fillOpacity="0.12" stroke={accent} strokeWidth="2.5" />
          <circle cx="100" cy="108" r="44" stroke={ink} strokeOpacity="0.22" strokeDasharray="4 4" />
          <path
            d="M100 132 C100 132 72 113 72 95 C72 85 80 78 88 78 C94 78 99 82 100 87 C101 82 106 78 112 78 C120 78 128 85 128 95 C128 113 100 132 100 132 Z"
            fill={accent}
          />
          <circle cx="42" cy="70" r="3" fill={accent} fillOpacity="0.65" />
          <circle cx="160" cy="80" r="2.5" fill={ink} fillOpacity="0.65" />
          <circle cx="152" cy="144" r="2" fill={accent} fillOpacity="0.55" />
        </svg>
      );

    case 'gift-stars':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <rect x="50" y="84" width="100" height="74" rx="10" fill={ink} fillOpacity="0.16" stroke={accent} strokeWidth="2.5" />
          <rect x="42" y="66" width="116" height="24" rx="7" fill={accent} />
          <rect x="92" y="66" width="16" height="92" fill={accent} fillOpacity="0.95" />
          <line x1="50" y1="122" x2="150" y2="122" stroke={accent} strokeOpacity="0.45" strokeWidth="3" />
          <path d="M100 66 C84 42 58 48 68 66 Z" stroke={accent} strokeWidth="3" fill={ink} fillOpacity="0.14" />
          <path d="M100 66 C116 42 142 48 132 66 Z" stroke={accent} strokeWidth="3" fill={ink} fillOpacity="0.14" />
          <path d="M48 34 L51 42 L59 45 L51 48 L48 56 L45 48 L37 45 L45 42 Z" fill={accent} />
          <path d="M152 24 L155 33 L164 36 L155 39 L152 48 L149 39 L140 36 L149 33 Z" fill={ink} />
          <circle cx="164" cy="96" r="2.5" fill={accent} fillOpacity="0.7" />
        </svg>
      );

    case 'fireworks':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="82" r="34" stroke={accent} strokeOpacity="0.22" strokeDasharray="2 5" />
          {Array.from({ length: 12 }, (_, i) => i * 30).map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 100 + Math.cos(rad) * 12;
            const y1 = 82 + Math.sin(rad) * 12;
            const x2 = 100 + Math.cos(rad) * (deg % 60 === 0 ? 52 : 40);
            const y2 = 82 + Math.sin(rad) * (deg % 60 === 0 ? 52 : 40);
            return (
              <g key={deg}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={deg % 60 === 0 ? accent : ink}
                  strokeWidth={deg % 60 === 0 ? '3' : '1.8'}
                  strokeLinecap="round"
                />
                <circle cx={x2} cy={y2} r={deg % 60 === 0 ? 3 : 2} fill={deg % 60 === 0 ? accent : ink} />
              </g>
            );
          })}
          <circle cx="100" cy="82" r="6" fill={accent} />
          {/* Secondary burst */}
          <path d="M44 36 L47 43 L54 46 L47 49 L44 56 L41 49 L34 46 L41 43 Z" fill={accent} />
          <path d="M156 126 L158.5 132 L164.5 134.5 L158.5 137 L156 143 L153.5 137 L147.5 134.5 L153.5 132 Z" fill={ink} />
        </svg>
      );

    case 'fireworks-hearts':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => i * 36).map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 100 + Math.cos(rad) * 20;
            const y1 = 88 + Math.sin(rad) * 20;
            const x2 = 100 + Math.cos(rad) * 54;
            const y2 = 88 + Math.sin(rad) * 54;
            return (
              <g key={deg}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={deg % 72 === 0 ? accent : ink}
                  strokeWidth="2.4"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />
                <circle cx={x2} cy={y2} r="2.5" fill={accent} />
              </g>
            );
          })}
          <path
            d="M100 112 C100 112 76 95 76 80 C76 71 83 65 90 65 C95 65 99 69 100 73 C101 69 105 65 110 65 C117 65 124 71 124 80 C124 95 100 112 100 112 Z"
            fill={accent}
          />
          <circle cx="42" cy="50" r="3" fill={ink} />
          <circle cx="160" cy="54" r="3" fill={accent} />
        </svg>
      );

    case 'sun-hills':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="92" r="48" fill={accent} fillOpacity="0.16" />
          <circle cx="100" cy="92" r="34" fill={accent} />
          <circle cx="100" cy="92" r="46" stroke={accent} strokeOpacity="0.45" strokeWidth="2" strokeDasharray="5 5" />
          {[-45, -20, 0, 20, 45].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={100 + Math.cos(rad) * 40}
                y1={92 + Math.sin(rad) * 40}
                x2={100 + Math.cos(rad) * 56}
                y2={92 + Math.sin(rad) * 56}
                stroke={accent}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            );
          })}
          <path d="M16 142 Q60 104 112 134 T188 128 V168 H16 Z" fill={ink} fillOpacity="0.22" />
          <path d="M16 152 Q72 120 124 146 T188 142 V168 H16 Z" fill={ink} fillOpacity="0.38" />
        </svg>
      );

    case 'lamp-book':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="70" r="34" fill={accent} fillOpacity="0.14" />
          <circle cx="100" cy="70" r="26" stroke={accent} strokeOpacity="0.4" strokeDasharray="3 5" />
          <path
            d="M36 130 Q68 116 100 130 Q132 116 164 130 V154 Q132 140 100 154 Q68 140 36 154 Z"
            fill={ink}
            fillOpacity="0.18"
            stroke={ink}
            strokeWidth="2"
          />
          <line x1="100" y1="130" x2="100" y2="154" stroke={ink} strokeWidth="2" />
          <path d="M100 44 C87 64 87 84 100 92 C113 84 113 64 100 44 Z" fill={accent} />
          <rect x="85" y="94" width="30" height="16" rx="4" fill={ink} fillOpacity="0.88" />
          <path d="M150 38 L152.5 44 L158.5 46.5 L152.5 49 L150 55 L147.5 49 L141.5 46.5 L147.5 44 Z" fill={accent} />
        </svg>
      );

    case 'snowflakes':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="90" r="54" stroke={accent} strokeOpacity="0.2" strokeDasharray="4 4" />
          {[0, 60, 120].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 100 90)`}>
              <line x1="100" y1="32" x2="100" y2="148" stroke={accent} strokeWidth="3" strokeLinecap="round" />
              <path d="M89 50 L100 61 L111 50" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M89 130 L100 119 L111 130" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ))}
          <circle cx="100" cy="90" r="9" fill={ink} />
          <circle cx="42" cy="52" r="3" fill={accent} />
          <circle cx="160" cy="126" r="3" fill={accent} />
          <circle cx="152" cy="46" r="2" fill={ink} fillOpacity="0.7" />
        </svg>
      );

    case 'moon-hills':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="106" cy="82" r="38" fill={accent} fillOpacity="0.12" />
          <circle cx="106" cy="82" r="32" stroke={accent} strokeOpacity="0.28" strokeDasharray="3 4" />
          <path
            d="M120 40 C98 42 82 60 82 82 C82 104 100 122 122 122 C106 124 90 112 90 92 C90 72 104 50 120 40 Z"
            fill={accent}
          />
          <path d="M54 44 L56.5 50 L62.5 52.5 L56.5 55 L54 61 L51.5 55 L45.5 52.5 L51.5 50 Z" fill={ink} />
          <circle cx="148" cy="58" r="2.5" fill={accent} />
          <circle cx="138" cy="36" r="2" fill={ink} fillOpacity="0.75" />
          <path d="M16 146 Q68 112 116 138 T186 132 V168 H16 Z" fill={ink} fillOpacity="0.26" />
          <path d="M16 156 Q80 132 132 152 T186 148 V168 H16 Z" fill={ink} fillOpacity="0.38" />
        </svg>
      );

    case 'olive-branch':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="90" r="52" stroke={accent} strokeOpacity="0.22" strokeWidth="1.5" />
          <path d="M46 136 Q96 102 154 44" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="74" cy="100" rx="15" ry="7.5" transform="rotate(-35 74 100)" fill={accent} />
          <ellipse cx="96" cy="112" rx="15" ry="7.5" transform="rotate(20 96 112)" fill={accent} />
          <ellipse cx="106" cy="74" rx="15" ry="7.5" transform="rotate(-40 106 74)" fill={accent} />
          <ellipse cx="126" cy="86" rx="15" ry="7.5" transform="rotate(15 126 86)" fill={accent} />
          <ellipse cx="136" cy="54" rx="13" ry="6.5" transform="rotate(-35 136 54)" fill={ink} fillOpacity="0.9" />
          <circle cx="88" cy="96" r="4" fill={ink} />
          <circle cx="116" cy="70" r="4" fill={ink} />
        </svg>
      );

    case 'candle-star':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="72" r="30" fill={accent} fillOpacity="0.16" />
          <circle cx="100" cy="72" r="24" stroke={accent} strokeOpacity="0.38" strokeDasharray="3 4" />
          <path d="M100 16 L104 28 L116 32 L104 36 L100 48 L96 36 L84 32 L96 28 Z" fill={accent} />
          <path d="M100 56 C90 70 90 82 100 89 C110 82 110 70 100 56 Z" fill={accent} />
          <rect x="85" y="92" width="30" height="62" rx="6" fill={ink} fillOpacity="0.92" />
          <path d="M85 104 Q100 112 115 104" stroke={accent} strokeOpacity="0.4" strokeWidth="2" />
          <rect x="72" y="152" width="56" height="9" rx="4.5" fill={accent} />
        </svg>
      );

    case 'birthday-cake':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="96" r="56" fill={accent} fillOpacity="0.1" />
          <circle cx="100" cy="96" r="50" stroke={accent} strokeOpacity="0.24" strokeDasharray="4 4" />
          {/* Three glowing candles */}
          {[76, 100, 124].map((cx, i) => (
            <g key={cx}>
              <path
                d={`M${cx} 28 C${cx - 6} 38 ${cx - 5} 45 ${cx} 48 C${cx + 5} 45 ${cx + 6} 38 ${cx} 28 Z`}
                fill={accent}
              />
              <rect x={cx - 3.5} y={50} width="7" height="24" rx="3" fill={i === 1 ? accent : ink} fillOpacity="0.92" />
            </g>
          ))}
          {/* Upper tier */}
          <rect x="66" y="74" width="68" height="32" rx="8" fill={ink} fillOpacity="0.16" stroke={accent} strokeWidth="2.5" />
          <path
            d="M68 85 Q80 94 90 85 Q100 94 110 85 Q120 94 132 85"
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Lower tier */}
          <rect x="48" y="106" width="104" height="42" rx="10" fill={ink} fillOpacity="0.22" stroke={ink} strokeWidth="2" />
          <path
            d="M50 120 Q65 130 80 120 Q95 130 110 120 Q125 130 150 120"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Decorative sprinkles */}
          <circle cx="72" cy="136" r="3" fill={accent} />
          <circle cx="100" cy="136" r="3" fill={ink} />
          <circle cx="128" cy="136" r="3" fill={accent} />
          {/* Cake stand */}
          <rect x="38" y="148" width="124" height="8" rx="4" fill={accent} />
          {/* Ambient stars */}
          <path d="M42 44 L44.5 50 L50.5 52.5 L44.5 55 L42 61 L39.5 55 L33.5 52.5 L39.5 50 Z" fill={accent} />
          <path d="M158 46 L160.5 52 L166.5 54.5 L160.5 57 L158 63 L155.5 57 L149.5 54.5 L155.5 52 Z" fill={ink} />
        </svg>
      );

    case 'wedding-rings':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="94" r="56" stroke={accent} strokeOpacity="0.24" strokeDasharray="4 4" />
          {/* Radiant diamond crest above */}
          <circle cx="100" cy="40" r="16" fill={accent} fillOpacity="0.16" />
          <path d="M100 22 L114 38 L100 54 L86 38 Z" fill={ink} fillOpacity="0.92" stroke={accent} strokeWidth="2" />
          <path d="M86 38 H114 M100 22 L95 38 L100 54 M100 22 L105 38 L100 54" stroke={accent} strokeWidth="1.4" />
          {/* Interlocking gold rings */}
          <circle cx="82" cy="100" r="30" stroke={accent} strokeWidth="5.5" />
          <circle cx="82" cy="100" r="24" stroke={ink} strokeOpacity="0.35" strokeWidth="1.2" />
          <circle cx="118" cy="100" r="30" stroke={ink} strokeOpacity="0.92" strokeWidth="5.5" />
          <circle cx="118" cy="100" r="24" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" />
          {/* Delicate laurel sprigs below */}
          <ellipse cx="76" cy="144" rx="14" ry="5" transform="rotate(-18 76 144)" fill={accent} fillOpacity="0.85" />
          <ellipse cx="124" cy="144" rx="14" ry="5" transform="rotate(18 124 144)" fill={accent} fillOpacity="0.85" />
          <circle cx="100" cy="148" r="4" fill={ink} />
          <circle cx="44" cy="64" r="2.5" fill={accent} />
          <circle cx="156" cy="64" r="2.5" fill={ink} />
        </svg>
      );

    case 'sunrise-smile':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="82" r="52" fill={accent} fillOpacity="0.14" />
          <circle cx="100" cy="82" r="34" fill={accent} />
          {[-60, -30, 0, 30, 60].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={100 + Math.cos(rad) * 41}
                y1={82 + Math.sin(rad) * 41}
                x2={100 + Math.cos(rad) * 56}
                y2={82 + Math.sin(rad) * 56}
                stroke={accent}
                strokeWidth="3"
                strokeLinecap="round"
              />
            );
          })}
          {/* Gentle morning clouds */}
          <rect x="34" y="96" width="44" height="14" rx="7" fill={ink} fillOpacity="0.86" />
          <circle cx="52" cy="95" r="9" fill={ink} fillOpacity="0.86" />
          <rect x="122" y="102" width="46" height="14" rx="7" fill={ink} fillOpacity="0.82" />
          <circle cx="144" cy="100" r="10" fill={ink} fillOpacity="0.82" />
          {/* Rolling horizon */}
          <path d="M18 142 Q64 114 112 138 T184 134 V166 H18 Z" fill={ink} fillOpacity="0.2" />
          <path d="M18 152 Q76 128 130 148 T184 146 V166 H18 Z" fill={ink} fillOpacity="0.36" />
          <path d="M154 40 L156.5 46 L162.5 48.5 L156.5 51 L154 57 L151.5 51 L145.5 48.5 L151.5 46 Z" fill={ink} />
        </svg>
      );

    case 'family-embrace':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="90" r="56" stroke={accent} strokeOpacity="0.26" strokeDasharray="4 4" />
          <circle cx="100" cy="90" r="44" fill={ink} fillOpacity="0.08" stroke={accent} strokeWidth="2" />
          {/* Protective laurel arcs */}
          <path d="M92 142 C60 128 54 84 72 56" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M108 142 C140 128 146 84 128 56" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="64" cy="96" rx="10" ry="4.5" transform="rotate(-24 64 96)" fill={ink} fillOpacity="0.85" />
          <ellipse cx="136" cy="96" rx="10" ry="4.5" transform="rotate(24 136 96)" fill={ink} fillOpacity="0.85" />
          {/* Central warm heart */}
          <path
            d="M100 120 C100 120 72 100 72 82 C72 72 80 65 88 65 C94 65 99 69 100 74 C101 69 106 65 112 65 C120 65 128 72 128 82 C128 100 100 120 100 120 Z"
            fill={accent}
          />
          <path d="M100 30 L103 38 L111 41 L103 44 L100 52 L97 44 L89 41 L97 38 Z" fill={accent} />
          <circle cx="100" cy="144" r="5" fill={accent} />
        </svg>
      );

    case 'rose-crest':
      return (
        <svg viewBox="0 0 200 180" fill="none" className={className} aria-hidden="true">
          <circle cx="100" cy="84" r="52" stroke={accent} strokeOpacity="0.22" strokeWidth="1.5" />
          {/* Stem & leaves */}
          <path d="M100 100 V156" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="80" cy="132" rx="16" ry="7" transform="rotate(-32 80 132)" fill={ink} fillOpacity="0.34" stroke={accent} strokeWidth="1.6" />
          <ellipse cx="120" cy="126" rx="16" ry="7" transform="rotate(32 120 126)" fill={ink} fillOpacity="0.34" stroke={accent} strokeWidth="1.6" />
          {/* Layered rose blossom */}
          <circle cx="100" cy="74" r="30" fill={accent} fillOpacity="0.24" />
          <path d="M72 72 C72 52 128 52 128 72 C128 96 114 106 100 106 C86 106 72 96 72 72 Z" fill={accent} />
          <path d="M80 72 C80 58 120 58 120 72 C120 88 110 96 100 96 C90 96 80 88 80 72 Z" fill={ink} fillOpacity="0.88" />
          <path d="M88 70 C88 62 112 62 112 72 C112 81 106 86 100 86 C94 86 88 81 88 70 Z" fill={accent} />
          <circle cx="100" cy="72" r="5.5" fill={ink} />
          {/* Twin heart accents */}
          <circle cx="48" cy="60" r="3" fill={accent} />
          <circle cx="152" cy="60" r="3" fill={ink} />
          <path d="M150 96 L152.5 102 L158.5 104.5 L152.5 107 L150 113 L147.5 107 L141.5 104.5 L147.5 102 Z" fill={accent} />
        </svg>
      );
  }
}
