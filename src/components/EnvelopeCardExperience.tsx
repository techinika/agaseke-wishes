import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flag, PartyPopper, Volume2, VolumeX, Wand2 } from 'lucide-react';
import type { CardTemplate, ParticleKind } from '../types/card';
import {
  playCardRevealFanfare,
  playEnvelopeOpenChime,
  playPageTurnChime,
  startFestiveMusic,
  stopFestiveMusic,
} from '../lib/festiveAudio';
import { resolvePalette, resolveParticles } from '../templates/data';
import { getCardPhrases } from '../lib/i18n';
import { CardBack } from './CardBack';
import { CardCover } from './CardCover';
import { ParticleCanvas } from './ParticleCanvas';

export type ExperienceStage = 'envelope' | 'opening-envelope' | 'cover' | 'inside' | 'back';

interface EnvelopeCardExperienceProps {
  template: CardTemplate;
  toName: string;
  fromName: string;
  message: string;
  customTitle?: string;
  customParticles?: ParticleKind;
  customPaletteKey?: string;
  isPreview?: boolean;
  onEnvelopeOpen?: () => void;
  onMakeOwn: () => void;
  onSayThankYou: (fromFirstName: string) => void;
  onReportClick?: () => void;
  onClosePreview?: () => void;
  closeLabel?: string;
}

export function EnvelopeCardExperience({
  template,
  toName,
  fromName,
  message,
  customTitle,
  customParticles,
  customPaletteKey,
  isPreview = false,
  onEnvelopeOpen,
  onMakeOwn,
  onSayThankYou,
  onReportClick,
  onClosePreview,
  closeLabel = 'Back to editor',
}: EnvelopeCardExperienceProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [stage, setStage] = useState<ExperienceStage>('envelope');
  const [revealedWordCount, setRevealedWordCount] = useState(0);
  const [skipReveal, setSkipReveal] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [burstKey, setBurstKey] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const stageRectRef = useRef<DOMRect | null>(null);
  const pointerRafRef = useRef<number>(0);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const isCoarsePointerRef = useRef<boolean>(false);
  const openedRef = useRef(false);
  const openTimerRef = useRef<number | null>(null);

  const palette = useMemo(
    () => resolvePalette(template, customPaletteKey),
    [template, customPaletteKey]
  );
  const particleKind = useMemo(
    () => resolveParticles(template, customParticles),
    [template, customParticles]
  );
  const displayTitle = (customTitle && customTitle.trim()) || template.frontTitle;
  const phrases = useMemo(() => getCardPhrases(template.locale), [template.locale]);

  const words = useMemo(() => {
    return message.trim().split(/(\s+)/).filter(Boolean);
  }, [message]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);

    const coarseMq = window.matchMedia('(pointer: coarse)');
    isCoarsePointerRef.current = coarseMq.matches;
    const coarseHandler = (e: MediaQueryListEvent) => {
      isCoarsePointerRef.current = e.matches;
    };
    coarseMq.addEventListener('change', coarseHandler);

    const invalidateRect = () => {
      stageRectRef.current = null;
    };
    window.addEventListener('resize', invalidateRect, { passive: true });

    return () => {
      mq.removeEventListener('change', handler);
      coarseMq.removeEventListener('change', coarseHandler);
      window.removeEventListener('resize', invalidateRect);
    };
  }, []);

  useEffect(() => {
    if (stage !== 'inside') return;
    if (reducedMotion || skipReveal) {
      setRevealedWordCount(words.length);
      return;
    }

    setRevealedWordCount(0);
    // Step smoothly at ~18Hz instead of 40Hz so mobile 3D cover flip stays butter-smooth
    const totalTokens = Math.max(words.length, 1);
    const stepMs = 55;
    const maxSteps = 44;
    const tokensPerTick = Math.max(1, Math.ceil(totalTokens / maxSteps));
    let count = 0;
    let intervalId: number | null = null;

    const startDelay = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        count = Math.min(totalTokens, count + tokensPerTick);
        setRevealedWordCount(count);
        if (count >= totalTokens && intervalId !== null) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
      }, stepMs);
    }, 160);

    return () => {
      window.clearTimeout(startDelay);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [stage, words, reducedMotion, skipReveal]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        stopFestiveMusic();
      } else if (soundEnabled && openedRef.current) {
        startFestiveMusic();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
      stopFestiveMusic();
    };
  }, [soundEnabled]);

  const handleOpenEnvelope = () => {
    if (stage !== 'envelope') return;
    if (!openedRef.current) {
      openedRef.current = true;
      onEnvelopeOpen?.();
    }
    if (soundEnabled) {
      playEnvelopeOpenChime();
      startFestiveMusic();
    }
    setBurstKey((k) => k + 1);

    if (reducedMotion) {
      setStage('inside');
      setLiveAnnouncement('Card opened');
      return;
    }

    setStage('opening-envelope');
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setStage('cover');
      setLiveAnnouncement('Envelope opened. Tap the card to read your message.');
    }, 820);
  };

  const handleOpenCover = () => {
    if (stage !== 'cover') return;
    if (soundEnabled) {
      playCardRevealFanfare();
      startFestiveMusic();
    }
    setBurstKey((k) => k + 1);
    setStage('inside');
    setLiveAnnouncement('Card opened');
  };

  const keyActionRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyActionRef.current = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }
    if (document.querySelector('[role="dialog"]')) return;

    if (e.key === 'ArrowRight') {
      if (stage === 'envelope') {
        e.preventDefault();
        handleOpenEnvelope();
      } else if (stage === 'cover') {
        e.preventDefault();
        handleOpenCover();
      } else if (stage === 'inside') {
        e.preventDefault();
        if (revealedWordCount < words.length && !skipReveal && !reducedMotion) {
          setSkipReveal(true);
        } else {
          if (soundEnabled) playPageTurnChime();
          setStage('back');
          setLiveAnnouncement('Back page of card');
        }
      }
    } else if (e.key === 'ArrowLeft') {
      if (stage === 'back') {
        e.preventDefault();
        if (soundEnabled) playPageTurnChime();
        setStage('inside');
        setLiveAnnouncement('Inside card message');
      } else if (stage === 'inside') {
        e.preventDefault();
        setSkipReveal(true);
        if (soundEnabled) playPageTurnChime();
        setStage('cover');
        setLiveAnnouncement('Returned to card cover');
      }
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keyActionRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (pointerRafRef.current) window.cancelAnimationFrame(pointerRafRef.current);
    };
  }, []);

  const flushPointerEffects = () => {
    pointerRafRef.current = 0;
    if (reducedMotion || isCoarsePointerRef.current) return;
    const el = stageRef.current;
    const pt = lastPointerRef.current;
    if (!el || !pt) return;

    if (!stageRectRef.current) {
      stageRectRef.current = el.getBoundingClientRect();
    }
    const rect = stageRectRef.current;
    const xPct = Math.max(0, Math.min(100, ((pt.x - rect.left) / Math.max(rect.width, 1)) * 100));
    const yPct = Math.max(0, Math.min(100, ((pt.y - rect.top) / Math.max(rect.height, 1)) * 100));
    el.style.setProperty('--ptr-x', `${xPct.toFixed(2)}%`);
    el.style.setProperty('--ptr-y', `${yPct.toFixed(2)}%`);
    if (glowRef.current) {
      glowRef.current.style.opacity = '1';
    }

    const nx = xPct / 100 - 0.5;
    const ny = yPct / 100 - 0.5;
    const rx = Math.max(-8, Math.min(8, -ny * 13));
    const ry = Math.max(-8, Math.min(8, nx * 13));
    el.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--env-tilt-rx', `${(rx * 0.7).toFixed(2)}deg`);
    el.style.setProperty('--env-tilt-ry', `${(ry * 0.7).toFixed(2)}deg`);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || isCoarsePointerRef.current || e.pointerType === 'touch') return;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    if (!pointerRafRef.current) {
      pointerRafRef.current = window.requestAnimationFrame(flushPointerEffects);
    }
  };

  const resetTilt = () => {
    if (pointerRafRef.current) {
      window.cancelAnimationFrame(pointerRafRef.current);
      pointerRafRef.current = 0;
    }
    if (glowRef.current) {
      glowRef.current.style.opacity = '0';
    }
    const el = stageRef.current;
    if (el) {
      el.style.setProperty('--tilt-rx', '0deg');
      el.style.setProperty('--tilt-ry', '0deg');
      el.style.setProperty('--env-tilt-rx', '0deg');
      el.style.setProperty('--env-tilt-ry', '0deg');
    }
  };

  const fromFirstName = useMemo(() => {
    return fromName.trim().split(/\s+/)[0] || '';
  }, [fromName]);

  const revealComplete =
    (stage === 'inside' || stage === 'back') &&
    (revealedWordCount >= words.length || skipReveal || reducedMotion);

  return (
    <div
      ref={stageRef}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      className="relative min-h-[100dvh] w-full overflow-x-hidden flex flex-col items-center justify-between px-4 py-5 select-none"
      style={{
        background: `radial-gradient(circle at 50% 25%, ${palette.bg2} 0%, ${palette.bg1} 100%)`,
        color: palette.ink,
      }}
    >
      {/* Interactive spotlight glow following desktop mouse pointer */}
      {!reducedMotion && (
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
          style={{
            opacity: 0,
            background: `radial-gradient(360px circle at var(--ptr-x, 50%) var(--ptr-y, 50%), ${palette.accent}2E 0%, transparent 72%)`,
          }}
        />
      )}

      <ParticleCanvas
        kind={particleKind}
        palette={palette}
        reducedMotion={reducedMotion}
        burstKey={burstKey}
      />

      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Top subtle controls */}
      <div className="relative z-20 w-full max-w-md flex items-center justify-between gap-2">
        {isPreview && onClosePreview ? (
          <button
            type="button"
            onClick={onClosePreview}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-black/30 hover:bg-black/45 text-white text-xs font-semibold backdrop-blur-xs border border-white/20 transition-colors"
          >
            {closeLabel}
          </button>
        ) : (
          <span
            className="text-base tracking-wide opacity-90"
            style={{ fontFamily: 'var(--font-script)' }}
          >
            Agaseke Wishes
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (next) {
              playPageTurnChime();
              startFestiveMusic();
            } else {
              stopFestiveMusic();
            }
          }}
          className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-black/25 hover:bg-black/40 text-white text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-xs border border-white/15 transition-colors whitespace-nowrap"
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute festive audio and chimes' : 'Turn on festive audio and chimes'}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{soundEnabled ? 'Audio on' : 'Audio off'}</span>
        </button>
      </div>

      {/* Main 3D Stage */}
      <div className="relative z-10 w-full max-w-md flex-1 flex flex-col items-center justify-center py-4 perspective-stage">
        {(stage === 'envelope' || stage === 'opening-envelope') && (
          <div className="w-full max-w-[330px] flex flex-col items-center">
            <button
              type="button"
              onClick={handleOpenEnvelope}
              className={`group relative w-full aspect-[4/3] focus-visible:outline-2 focus-visible:outline-white rounded-2xl ${
                stage === 'envelope' ? 'animate-float-slow cursor-pointer' : 'pointer-events-none'
              }`}
              style={{
                transform:
                  stage === 'opening-envelope'
                    ? 'translateY(36px) scale(0.96)'
                    : 'rotateX(var(--env-tilt-rx, 0deg)) rotateY(var(--env-tilt-ry, 0deg))',
                opacity: stage === 'opening-envelope' ? 0.15 : 1,
                transition: 'transform 220ms ease-out, opacity 700ms ease',
              }}
              aria-label={`Open card envelope for ${toName}`}
            >
              <div
                className="absolute inset-0 rounded-2xl shadow-2xl border border-white/20"
                style={{ backgroundColor: palette.envelope }}
              />

              {/* Peeking inner card sliding up during open */}
              <div
                className="absolute inset-x-4 top-3 bottom-3 rounded-xl shadow-md overflow-hidden"
                style={{
                  backgroundColor: palette.paper,
                  transform: stage === 'opening-envelope' ? 'translateY(-110px)' : 'translateY(0)',
                  transition: 'transform 680ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <div className="w-full h-full p-4 flex flex-col items-center justify-center text-ink">
                  <span className="text-[11px] uppercase tracking-widest opacity-50">Agaseke Wishes</span>
                  <span className="mt-1 font-script text-2xl text-center" style={{ fontFamily: 'var(--font-script)' }}>
                    {displayTitle}
                  </span>
                </div>
              </div>

              <div
                className="absolute inset-x-0 bottom-0 h-[72%] rounded-b-2xl border-t border-white/15 flex flex-col items-center justify-center px-5"
                style={{
                  backgroundColor: palette.envelope,
                  boxShadow: 'inset 0 8px 18px rgba(0,0,0,0.2)',
                }}
              >
                <p
                  className="text-2xl sm:text-3xl leading-snug truncate max-w-full"
                  style={{ fontFamily: 'var(--font-script)', color: palette.ink }}
                >
                  For {toName || 'you'}
                </p>
                <span
                  className="mt-2 inline-block w-10 h-1 rounded-full opacity-75"
                  style={{ backgroundColor: palette.accent }}
                />
              </div>

              <div
                className="absolute inset-x-0 top-0 h-[56%] origin-top preserve-3d"
                style={{
                  transform: stage === 'opening-envelope' ? 'rotateX(175deg)' : 'rotateX(0deg)',
                  transition: 'transform 500ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <svg viewBox="0 0 320 135" className="w-full h-full drop-shadow-md" preserveAspectRatio="none">
                  <path
                    d="M0,12 Q0,0 12,0 L308,0 Q320,0 320,12 L168,125 Q160,132 152,125 Z"
                    fill={palette.envelopeFlap}
                  />
                  <circle cx="160" cy="108" r="15" fill={palette.accent} />
                  <circle cx="160" cy="108" r="11.5" fill="none" stroke={palette.envelopeFlap} strokeOpacity="0.45" strokeWidth="1.2" />
                  <path d="M160 101 L162 106 L167 108 L162 110 L160 115 L158 110 L153 108 L158 106 Z" fill={palette.envelopeFlap} fillOpacity="0.75" />
                </svg>
              </div>
            </button>

            <p className="mt-6 text-sm font-medium tracking-wide animate-hint-pulse">
              Tap to open
            </p>
          </div>
        )}

        {(stage === 'cover' || stage === 'inside' || stage === 'back') && (
          <div className="relative w-full max-w-[340px] aspect-[3/4] perspective-stage">
            <div
              className="relative w-full h-full preserve-3d rounded-2xl shadow-2xl"
              style={{
                transform: 'rotateX(var(--tilt-rx, 0deg)) rotateY(var(--tilt-ry, 0deg))',
                transition: 'transform 160ms ease-out',
              }}
            >
              {/* Inner spread + Back cover flip body */}
              <div
                className="absolute inset-0 w-full h-full preserve-3d"
                style={{
                  transform: stage === 'back' ? 'rotateY(-180deg)' : 'rotateY(0deg)',
                  transition: reducedMotion
                    ? 'transform 250ms ease'
                    : 'transform 750ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* Inside message page */}
                <div
                  onClick={() => {
                    if (stage === 'inside' && !revealComplete) {
                      setSkipReveal(true);
                    }
                  }}
                  className="absolute inset-0 backface-hidden rounded-2xl p-6 sm:p-7 flex flex-col justify-between overflow-y-auto overscroll-contain border border-black/10"
                  style={{
                    backgroundColor: palette.paper,
                    color: '#18181B',
                    pointerEvents: stage === 'inside' ? 'auto' : 'none',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (revealComplete) setSkipReveal(true);
                          if (soundEnabled) playPageTurnChime();
                          setStage('cover');
                          setLiveAnnouncement('Returned to card cover');
                        }}
                        className="min-h-[32px] -ml-1.5 px-2 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900 hover:bg-black/5 transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Cover</span>
                      </button>
                    </div>

                    <p
                      className="text-3xl leading-snug"
                      style={{ fontFamily: 'var(--font-script)', color: palette.bg1 }}
                    >
                      {phrases.greetingPrefix} {toName || phrases.fallbackRecipient},
                    </p>

                    <div
                      className="mt-4 text-[18px] sm:text-[19px] leading-relaxed whitespace-pre-line select-text"
                      style={{ fontFamily: 'var(--font-serif)', color: '#18181B' }}
                    >
                      <span className="sr-only">{message}</span>
                      <span aria-hidden="true">
                        {words.map((token, idx) => (
                          <span
                            key={idx}
                            style={{
                              opacity: idx < revealedWordCount ? 1 : 0,
                              transition: reducedMotion ? 'none' : 'opacity 240ms ease-out',
                            }}
                          >
                            {token}
                          </span>
                        ))}
                      </span>
                    </div>
                  </div>

                  <div className="pt-5 mt-4 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs text-zinc-500">{phrases.closing}</p>
                      <p
                        className="text-2xl leading-tight"
                        style={{
                          fontFamily: 'var(--font-script)',
                          color: palette.bg1,
                          opacity: revealComplete ? 1 : 0,
                          transition: 'opacity 350ms ease',
                        }}
                      >
                        {fromName || 'A friend'}
                      </p>
                    </div>

                    {!revealComplete && stage === 'inside' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSkipReveal(true);
                        }}
                        className="text-xs font-medium text-zinc-500 hover:text-zinc-800 underline"
                      >
                        Skip
                      </button>
                    ) : stage === 'inside' && revealComplete ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (soundEnabled) playPageTurnChime();
                          setStage('back');
                          setLiveAnnouncement('Back page of card');
                        }}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 hover:bg-black/5 transition-colors"
                        style={{ color: palette.bg1 }}
                      >
                        <span>Last page</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Last / Back page */}
                <div
                  className="absolute inset-0 backface-hidden rounded-2xl overflow-hidden border border-white/20"
                  style={{
                    transform: 'rotateY(180deg)',
                    pointerEvents: stage === 'back' ? 'auto' : 'none',
                  }}
                >
                  <CardBack
                    template={template}
                    toName={toName}
                    fromName={fromName}
                    paletteOverride={palette}
                    onFlipToInside={() => {
                      if (soundEnabled) playPageTurnChime();
                      setStage('inside');
                      setLiveAnnouncement('Inside card message');
                    }}
                    className="w-full h-full"
                  />
                </div>
              </div>

              {/* Hinged front cover */}
              <button
                type="button"
                onClick={handleOpenCover}
                disabled={stage !== 'cover'}
                aria-label="Tap the card cover to read inside"
                className="absolute inset-0 w-full h-full origin-left preserve-3d rounded-2xl focus-visible:outline-2 focus-visible:outline-white"
                style={{
                  transform: stage === 'inside' || stage === 'back' ? 'rotateY(-160deg)' : 'rotateY(0deg)',
                  opacity: stage === 'back' || (stage === 'inside' && reducedMotion) ? 0 : 1,
                  pointerEvents: stage === 'cover' ? 'auto' : 'none',
                  transition: reducedMotion
                    ? 'opacity 300ms ease'
                    : 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms ease',
                }}
              >
                <div className="absolute inset-0 backface-hidden rounded-2xl overflow-hidden shadow-2xl border border-white/20">
                  <CardCover
                    template={template}
                    toName={toName}
                    customTitle={customTitle}
                    paletteOverride={palette}
                    className="w-full h-full"
                  />
                </div>
                <div
                  className="absolute inset-0 backface-hidden rounded-2xl border border-black/10"
                  style={{
                    backgroundColor: palette.paper,
                    transform: 'rotateY(180deg)',
                  }}
                />
              </button>
            </div>

            {stage === 'cover' && (
              <p className="mt-5 text-center text-sm font-medium tracking-wide animate-hint-pulse">
                Tap the card
              </p>
            )}
          </div>
        )}
      </div>

      {/* Post-reveal actions */}
      <div className="relative z-20 w-full max-w-md pt-3 pb-1">
        {revealComplete ? (
          <div className="flex flex-col items-center gap-2.5 text-center">
            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onMakeOwn}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white text-ink font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 hover:bg-cream transition-colors shadow-sm"
              >
                <Wand2 className="w-4 h-4 text-agaseke-red" />
                <span>Make your own</span>
              </button>
              <button
                type="button"
                onClick={() => onSayThankYou(fromFirstName)}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-black/30 hover:bg-black/45 text-white font-semibold text-xs sm:text-sm border border-white/25 backdrop-blur-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <PartyPopper className="w-4 h-4" />
                <span>Say thank you</span>
              </button>
            </div>

            {onReportClick && !isPreview && (
              <button
                type="button"
                onClick={onReportClick}
                className="inline-flex items-center gap-1 text-[11px] opacity-70 hover:opacity-100 underline"
              >
                <Flag className="w-3 h-3" />
                <span>Report</span>
              </button>
            )}
          </div>
        ) : (
          <div className="h-[72px]" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
