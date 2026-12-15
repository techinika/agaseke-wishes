import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Eye, Palette, PartyPopper, RotateCcw, Send, Type, Wand2 } from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { useAuth } from '../context/AuthContext';
import { auth, db } from '../lib/firebase';
import { createCardFromDraft, docToCardRecord, updateExistingCardText } from '../lib/cardsApi';
import { getCardPhrases } from '../lib/i18n';
import {
  createNewDraft,
  getActiveDraftId,
  loadDrafts,
  removeDraft,
  saveDraft,
  setActiveDraftId,
} from '../lib/drafts';
import { validateAndSanitizeCard } from '../lib/sanitize';
import {
  FESTIVE_COLOR_THEMES,
  OCCASION_FILTERS,
  PARTICLE_EFFECT_OPTIONS,
  TEMPLATES,
  getTemplateById,
  resolvePalette,
  resolveParticles,
} from '../templates/data';
import { CardBack } from '../components/CardBack';
import { CardCover } from '../components/CardCover';
import { EnvelopeCardExperience } from '../components/EnvelopeCardExperience';
import { LoginGateSheet } from '../components/LoginGateSheet';
import { ParticleCanvas } from '../components/ParticleCanvas';
import { SendSheet } from '../components/SendSheet';
import type { CardRecord, GuestDraft, Occasion, ParticleKind, SentChannel } from '../types/card';

interface EditorPageProps {
  queryString: string;
  onNavigate: (path: string) => void;
}

export function EditorPage({ queryString, onNavigate }: EditorPageProps) {
  const { user, authReady } = useAuth();
  const params = useMemo(() => new URLSearchParams(queryString), [queryString]);
  const requestedTemplate = params.get('template');
  const requestedTo = params.get('to');
  const editCardId = params.get('edit');

  const [drafts, setDrafts] = useState<GuestDraft[]>(() => loadDrafts());
  const [draft, setDraft] = useState<GuestDraft>(() => {
    const existing = loadDrafts();
    if (requestedTemplate || requestedTo) {
      const fresh = createNewDraft(requestedTemplate || undefined, requestedTo || undefined);
      saveDraft(fresh);
      return fresh;
    }
    const activeId = getActiveDraftId();
    const found = existing.find((d) => d.draftId === activeId) || existing[0];
    if (found) return found;
    const initial = createNewDraft();
    saveDraft(initial);
    return initial;
  });

  const [editingCard, setEditingCard] = useState<CardRecord | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editCardId));
  const [occasionFilter, setOccasionFilter] = useState<'all' | Occasion>('all');
  const [messageIndex, setMessageIndex] = useState(0);
  const [previewSide, setPreviewSide] = useState<'cover' | 'inside' | 'back'>('cover');
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [showLoginGate, setShowLoginGate] = useState(false);
  const [sendCard, setSendCard] = useState<CardRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [effectBurstKey, setEffectBurstKey] = useState(0);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const prefilledSenderRef = useRef(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const latestDraftRef = useRef(draft);
  const editingCardRef = useRef(editingCard);
  latestDraftRef.current = draft;
  editingCardRef.current = editingCard;

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        setIsInputFocused(true);
      }
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        setIsInputFocused(tag === 'INPUT' || tag === 'TEXTAREA');
      }, 60);
    };
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);
    return () => {
      window.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  useEffect(() => {
    if (prefilledSenderRef.current || editCardId || editingCard) return;
    const displayName = user?.displayName?.trim();
    if (!displayName) return;
    prefilledSenderRef.current = true;
    setDraft((prev) => {
      if (prev.fromName.trim()) return prev;
      return {
        ...prev,
        fromName: displayName.slice(0, APP_CONFIG.limits.fromNameMax),
        updatedAt: Date.now(),
      };
    });
  }, [user, editCardId, editingCard]);

  useEffect(() => {
    if (!showFullPreview) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowFullPreview(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showFullPreview]);

  useEffect(() => {
    if (editCardId) return;
    if (!requestedTemplate && !requestedTo) return;
    setDraft((prev) => {
      const nextTplId = requestedTemplate ? getTemplateById(requestedTemplate).id : prev.templateId;
      const nextTo = requestedTo !== null ? requestedTo : prev.toName;
      if (prev.templateId === nextTplId && prev.toName === nextTo) return prev;
      const nextTpl = getTemplateById(nextTplId);
      const prevMessages = getTemplateById(prev.templateId).messages;
      const isDefaultMsg = prevMessages.includes(prev.message.trim()) || !prev.message.trim();
      return {
        ...prev,
        templateId: nextTpl.id,
        locale: nextTpl.locale,
        toName: nextTo,
        message: isDefaultMsg ? nextTpl.messages[0] : prev.message,
        updatedAt: Date.now(),
      };
    });
  }, [requestedTemplate, requestedTo, editCardId]);

  useEffect(() => {
    if (!editCardId) {
      setEditingCard(null);
      setLoadingEdit(false);
      return;
    }
    if (!authReady) return;
    if (!user) {
      setLoadingEdit(false);
      return;
    }

    let cancelled = false;
    setLoadingEdit(true);
    getDoc(doc(db, APP_CONFIG.collections.cards, editCardId))
      .then((snap) => {
        if (cancelled) return;
        if (!snap.exists()) {
          setError('Card could not be found.');
          return;
        }
        const card = docToCardRecord(snap.id, snap.data() as Record<string, unknown>);
        if (card.ownerUid !== user.uid) {
          setError('You can only edit your own cards.');
          return;
        }
        setEditingCard(card);
        setDraft({
          draftId: `edit_${card.id}`,
          templateId: card.templateId,
          toName: card.toName,
          fromName: card.fromName,
          message: card.message,
          customTitle: card.customTitle,
          customParticles: card.customParticles,
          customPaletteKey: card.customPaletteKey,
          locale: card.locale,
          updatedAt: Date.now(),
        });
      })
      .catch(() => {
        if (!cancelled) setError('Could not load this card for editing.');
      })
      .finally(() => {
        if (!cancelled) setLoadingEdit(false);
      });

    return () => {
      cancelled = true;
    };
  }, [editCardId, authReady, user]);

  useEffect(() => {
    if (editingCard) return;
    const timer = window.setTimeout(() => {
      const next = saveDraft(latestDraftRef.current);
      setDrafts(next);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [draft, editingCard]);

  useEffect(() => {
    const flushDraft = () => {
      if (!editingCardRef.current) {
        saveDraft(latestDraftRef.current);
      }
    };
    const onVisChange = () => {
      if (document.hidden) flushDraft();
    };
    window.addEventListener('pagehide', flushDraft);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pagehide', flushDraft);
      document.removeEventListener('visibilitychange', onVisChange);
      flushDraft();
    };
  }, []);

  const template = useMemo(() => getTemplateById(draft.templateId), [draft.templateId]);
  const resolvedPalette = useMemo(
    () => resolvePalette(template, draft.customPaletteKey),
    [template, draft.customPaletteKey]
  );
  const resolvedParticles = useMemo(
    () => resolveParticles(template, draft.customParticles),
    [template, draft.customParticles]
  );
  const insidePhrases = useMemo(() => getCardPhrases(template.locale), [template.locale]);

  const visibleTemplates = useMemo(() => {
    if (occasionFilter === 'all') return TEMPLATES;
    return TEMPLATES.filter((t) => t.occasion === occasionFilter || t.secondaryOccasion === occasionFilter);
  }, [occasionFilter]);

  useEffect(() => {
    const container = pickerRef.current;
    if (!container) return;
    const activeEl = Array.from(container.querySelectorAll<HTMLElement>('[data-template-id]')).find(
      (el) => el.dataset.templateId === template.id
    );
    if (activeEl) {
      const targetLeft = Math.max(
        0,
        activeEl.offsetLeft - (container.clientWidth - activeEl.clientWidth) / 2
      );
      container.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }, [template.id, occasionFilter, loadingEdit]);

  const handleSelectTemplate = (templateId: string) => {
    const nextTpl = getTemplateById(templateId);
    const prevMessages = template.messages;
    const isUsingDefaultMsg = prevMessages.includes(draft.message.trim()) || !draft.message.trim();
    const isUsingDefaultTitle =
      !draft.customTitle || draft.customTitle.trim() === template.frontTitle;

    setMessageIndex(0);
    setDraft((prev) => ({
      ...prev,
      templateId: nextTpl.id,
      locale: nextTpl.locale,
      message: isUsingDefaultMsg ? nextTpl.messages[0] : prev.message,
      customTitle: isUsingDefaultTitle ? undefined : prev.customTitle,
      updatedAt: Date.now(),
    }));
  };

  const selectTemplateRef = useRef<(templateId: string) => void>(() => {});
  selectTemplateRef.current = handleSelectTemplate;

  const handleCycleMessage = () => {
    const nextIdx = (messageIndex + 1) % template.messages.length;
    setMessageIndex(nextIdx);
    setDraft((prev) => ({
      ...prev,
      message: template.messages[nextIdx],
      updatedAt: Date.now(),
    }));
  };

  const handleCreateOrUpdateCard = async (signedInUser?: User) => {
    setError(null);
    const activeUser = signedInUser || user || auth.currentUser;
    const check = validateAndSanitizeCard({
      templateId: draft.templateId,
      toName: draft.toName,
      fromName: draft.fromName,
      message: draft.message,
      customTitle: draft.customTitle,
      customParticles: draft.customParticles,
      customPaletteKey: draft.customPaletteKey,
      locale: draft.locale,
      isVerifiedUser: Boolean(activeUser?.emailVerified),
    });

    if (!check.ok) {
      setError(check.error || 'Please check your card fields.');
      return;
    }

    if (!activeUser) {
      setShowLoginGate(true);
      return;
    }

    setSubmitting(true);
    try {
      if (editingCard) {
        const updated = await updateExistingCardText(editingCard.id, check.sanitized!);
        setEditingCard(updated);
        setSendCard(updated);
      } else {
        const created = await createCardFromDraft(check.sanitized!);
        removeDraft(draft.draftId);
        setDrafts(loadDrafts());
        setEditingCard(created);
        setSendCard(created);
        if (typeof window !== 'undefined') {
          window.history.replaceState({}, '', `/new?edit=${encodeURIComponent(created.id)}`);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your card. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchDraft = (d: GuestDraft) => {
    setActiveDraftId(d.draftId);
    setDraft(d);
    setError(null);
  };

  const handleNewBlankDraft = () => {
    const fresh = createNewDraft(draft.templateId);
    setDraft(fresh);
    setError(null);
  };

  const handleStartNewCard = () => {
    setEditingCard(null);
    setSendCard(null);
    setError(null);
    const fresh = createNewDraft(draft.templateId);
    setDraft(fresh);
    if (editCardId || requestedTemplate || requestedTo) {
      onNavigate('/new');
    }
  };

  const renderedTemplateThumbnails = useMemo(
    () =>
      visibleTemplates.map((tpl) => {
        const selected = tpl.id === template.id;
        return (
          <button
            key={tpl.id}
            type="button"
            data-template-id={tpl.id}
            onClick={() => selectTemplateRef.current(tpl.id)}
            className={`snap-start shrink-0 w-[120px] rounded-xl overflow-hidden text-left transition-all border-2 ${
              selected
                ? 'border-agaseke-red ring-2 ring-agaseke-red/25'
                : 'border-black/10 dark:border-white/10 opacity-85 hover:opacity-100'
            }`}
          >
            <div className="aspect-[3/4] w-full">
              <CardCover template={tpl} compact className="w-full h-full" />
            </div>
            <div className="bg-white dark:bg-zinc-900 px-2 py-1.5">
              <p className="text-[11px] font-semibold truncate">{tpl.name}</p>
            </div>
          </button>
        );
      }),
    [visibleTemplates, template.id]
  );

  const activeParticleMeta = PARTICLE_EFFECT_OPTIONS.find((p) => p.id === resolvedParticles);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-10">
      {/* Header + Drafts bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {editingCard ? `Edit card for ${editingCard.toName}` : 'Make a card'}
          </h1>
        </div>

        {editingCard ? (
          <button
            type="button"
            onClick={handleStartNewCard}
            className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium btn-festive-outline whitespace-nowrap shrink-0"
          >
            + New card
          </button>
        ) : (
          drafts.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
              {drafts.slice(0, 3).map((d, idx) => (
                <button
                  key={d.draftId}
                  type="button"
                  onClick={() => handleSwitchDraft(d)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border ${
                    d.draftId === draft.draftId
                      ? 'border-agaseke-red bg-agaseke-red/10 text-agaseke-red'
                      : 'border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900'
                  }`}
                >
                  {d.toName ? `To ${d.toName}` : `Draft ${idx + 1}`}
                </button>
              ))}
              <button
                type="button"
                onClick={handleNewBlankDraft}
                className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium btn-festive-outline whitespace-nowrap shrink-0"
              >
                + New draft
              </button>
            </div>
          )
        )}
      </div>

      {editingCard?.sentAt && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
          Anyone who already opened this card will see the new text.
        </div>
      )}

      {loadingEdit ? (
        <div className="mt-8 h-64 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
      ) : editCardId && authReady && !user ? (
        <div className="mt-8 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-8 text-center max-w-lg mx-auto">
          <h2 className="text-lg font-bold">Sign in to edit this card</h2>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
            Continue with Google to load and edit your saved card.
          </p>
          <button
            type="button"
            onClick={() => setShowLoginGate(true)}
            className="mt-5 min-h-[46px] px-5 py-2.5 rounded-xl btn-festive text-sm font-semibold"
          >
            Continue with Google
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Template Picker & Live Card Preview */}
          <div className="lg:col-span-6 space-y-5">
            {/* Occasion Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {OCCASION_FILTERS.map((f) => {
                const active = occasionFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOccasionFilter(f.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'btn-festive'
                        : 'bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* Horizontal Snap Template Picker (120px thumbnails) */}
            <div ref={pickerRef} className="relative flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
              {renderedTemplateThumbnails}
            </div>

            {/* Live Card Preview */}
            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="inline-flex rounded-xl bg-cream dark:bg-zinc-950 p-1 border border-black/5 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setPreviewSide('cover')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      previewSide === 'cover'
                        ? 'bg-white dark:bg-zinc-800 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    Cover
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSide('inside')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      previewSide === 'inside'
                        ? 'bg-white dark:bg-zinc-800 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    Inside
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSide('back')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      previewSide === 'back'
                        ? 'bg-white dark:bg-zinc-800 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    Back
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowFullPreview(true)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl btn-festive-outline text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Eye className="w-4 h-4 text-agaseke-red" />
                  <span>Preview 3D</span>
                </button>
              </div>

              <div className="relative max-w-[320px] mx-auto aspect-[3/4] rounded-2xl overflow-hidden shadow-md border border-black/10">
                <ParticleCanvas
                  kind={resolvedParticles}
                  palette={resolvedPalette}
                  reducedMotion={false}
                  burstKey={effectBurstKey}
                  contained
                />
                {previewSide === 'cover' ? (
                  <CardCover
                    template={template}
                    toName={draft.toName || 'Friend'}
                    customTitle={draft.customTitle}
                    paletteOverride={resolvedPalette}
                    className="w-full h-full"
                  />
                ) : previewSide === 'inside' ? (
                  <div
                    className="w-full h-full p-5 sm:p-6 flex flex-col justify-between overflow-y-auto"
                    style={{ backgroundColor: resolvedPalette.paper, color: '#18181B' }}
                  >
                    <div>
                      <p
                        className="text-2xl sm:text-3xl"
                        style={{ fontFamily: 'var(--font-script)', color: resolvedPalette.bg1 }}
                      >
                        {insidePhrases.greetingPrefix} {draft.toName || insidePhrases.fallbackRecipient},
                      </p>
                      <p
                        className="mt-3 text-[18px] leading-relaxed whitespace-pre-line break-words"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {draft.message || template.messages[0]}
                      </p>
                    </div>
                    <div className="pt-4">
                      <p className="text-[11px] text-zinc-500">{insidePhrases.closing}</p>
                      <p
                        className="text-2xl leading-tight"
                        style={{ fontFamily: 'var(--font-script)', color: resolvedPalette.bg1 }}
                      >
                        {draft.fromName || 'Your name'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <CardBack
                    template={template}
                    toName={draft.toName || 'Friend'}
                    fromName={draft.fromName || 'Your name'}
                    paletteOverride={resolvedPalette}
                    className="w-full h-full"
                  />
                )}
              </div>

              <div className="mt-3 flex items-center justify-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <span>
                  Effect: <span className="font-semibold text-ink dark:text-cream">{activeParticleMeta?.label}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setEffectBurstKey((k) => k + 1)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cream dark:bg-zinc-800 hover:text-agaseke-red transition-colors font-medium"
                  title="Replay confetti burst"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Editor Form + Festive Customization */}
          <div className="lg:col-span-6 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-5">
            {/* Cover Title Customization */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="card-cover-title" className="text-sm font-semibold inline-flex items-center gap-1.5">
                  <Type className="w-4 h-4 text-agaseke-red" />
                  <span>Cover title</span>
                </label>
                {draft.customTitle && draft.customTitle !== template.frontTitle && (
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, customTitle: undefined, updatedAt: Date.now() }))}
                    className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-agaseke-red inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
              <input
                id="card-cover-title"
                type="text"
                maxLength={60}
                value={draft.customTitle ?? template.frontTitle}
                onChange={(e) => {
                  setPreviewSide('cover');
                  setDraft((prev) => ({ ...prev, customTitle: e.target.value, updatedAt: Date.now() }));
                }}
                placeholder={template.frontTitle}
                className="mt-1.5 w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-cream/40 dark:bg-zinc-950 text-base focus:outline-2 focus:outline-agaseke-red"
              />
            </div>

            {/* Recipient & Sender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="card-to" className="text-sm font-semibold">
                    To (name)
                  </label>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {draft.toName.length}/{APP_CONFIG.limits.toNameMax}
                  </span>
                </div>
                <input
                  id="card-to"
                  type="text"
                  maxLength={APP_CONFIG.limits.toNameMax}
                  value={draft.toName}
                  onChange={(e) => setDraft((prev) => ({ ...prev, toName: e.target.value, updatedAt: Date.now() }))}
                  placeholder="e.g. Aline"
                  className="mt-1.5 w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-cream/40 dark:bg-zinc-950 text-base focus:outline-2 focus:outline-agaseke-red"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="card-from" className="text-sm font-semibold">
                    From (name)
                  </label>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {draft.fromName.length}/{APP_CONFIG.limits.fromNameMax}
                  </span>
                </div>
                <input
                  id="card-from"
                  type="text"
                  maxLength={APP_CONFIG.limits.fromNameMax}
                  value={draft.fromName}
                  onChange={(e) => setDraft((prev) => ({ ...prev, fromName: e.target.value, updatedAt: Date.now() }))}
                  placeholder="e.g. Jean Paul"
                  className="mt-1.5 w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-cream/40 dark:bg-zinc-950 text-base focus:outline-2 focus:outline-agaseke-red"
                />
              </div>
            </div>

            {/* Inside Message */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="card-message" className="text-sm font-semibold">
                  Message
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewSide('inside');
                    handleCycleMessage();
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-lg btn-festive-outline text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Wand2 className="w-3.5 h-3.5 text-agaseke-red" />
                  <span>
                    Another message ({messageIndex + 1}/{template.messages.length})
                  </span>
                </button>
              </div>
              <textarea
                id="card-message"
                rows={4}
                maxLength={APP_CONFIG.limits.messageMax}
                value={draft.message}
                onFocus={() => setPreviewSide('inside')}
                onChange={(e) => setDraft((prev) => ({ ...prev, message: e.target.value, updatedAt: Date.now() }))}
                placeholder="Write your warm note here..."
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-cream/40 dark:bg-zinc-950 text-base leading-relaxed focus:outline-2 focus:outline-agaseke-red"
              />
              <div className="mt-1 flex justify-end text-xs text-zinc-500">
                <span className="tabular-nums">
                  {draft.message.length}/{APP_CONFIG.limits.messageMax}
                </span>
              </div>
            </div>

            {/* Festive Color Theme Customization */}
            <div className="rounded-xl bg-cream/60 dark:bg-zinc-950/60 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold inline-flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-agaseke-red" />
                  <span>Festive colors</span>
                </span>
                <span className="text-xs text-zinc-500">
                  {FESTIVE_COLOR_THEMES.find((t) => t.key === draft.customPaletteKey)?.label || 'Template original'}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewSide('cover');
                    setDraft((prev) => ({ ...prev, customPaletteKey: undefined, updatedAt: Date.now() }));
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 border ${
                    !draft.customPaletteKey
                      ? 'border-agaseke-red ring-2 ring-agaseke-red/20 bg-agaseke-red/5'
                      : 'border-black/12 dark:border-white/15'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/40"
                    style={{ background: `linear-gradient(135deg, ${template.palette.bg1}, ${template.palette.accent})` }}
                  />
                  <span>Original</span>
                </button>

                {FESTIVE_COLOR_THEMES.map((theme) => {
                  const active = draft.customPaletteKey === theme.key;
                  return (
                    <button
                      key={theme.key}
                      type="button"
                      onClick={() => {
                        setPreviewSide('cover');
                        setDraft((prev) => ({ ...prev, customPaletteKey: theme.key, updatedAt: Date.now() }));
                      }}
                      title={theme.label}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-2 border transition-all ${
                        active
                          ? 'border-agaseke-red ring-2 ring-agaseke-red/20 bg-agaseke-red/5 font-semibold'
                          : 'border-black/12 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${theme.palette.bg1} 55%, ${theme.palette.accent} 100%)`,
                        }}
                      />
                      <span>{theme.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3D Opening Confetti & Particle Customization */}
            <div className="rounded-xl bg-cream/60 dark:bg-zinc-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold inline-flex items-center gap-1.5">
                  <PartyPopper className="w-4 h-4 text-agaseke-red" />
                  <span>Opening confetti</span>
                </span>
                {draft.customParticles && draft.customParticles !== template.particles && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, customParticles: undefined, updatedAt: Date.now() }));
                      setEffectBurstKey((k) => k + 1);
                    }}
                    className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-agaseke-red inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {PARTICLE_EFFECT_OPTIONS.map((opt) => {
                  const active = resolvedParticles === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, customParticles: opt.id, updatedAt: Date.now() }));
                        setEffectBurstKey((k) => k + 1);
                      }}
                      title={opt.description}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        active
                          ? 'btn-festive'
                          : 'border border-black/12 dark:border-white/15 bg-cream/40 dark:bg-zinc-950 hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                {error}
              </p>
            )}

            {/* Desktop & Mobile In-Flow Action Button (always visible when typing on mobile) */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCreateOrUpdateCard()}
                className="min-h-[48px] flex-1 px-5 py-3 rounded-xl btn-festive font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Saving card...' : editingCard ? 'Save changes' : 'Get my link'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sticky Primary CTA (hidden while soft keyboard is open so typing area stays clear) */}
      {!isInputFocused && (
        <div className="md:hidden fixed bottom-14 left-0 right-0 z-30 px-4 py-2.5 bg-cream/95 dark:bg-ink/95 backdrop-blur-md shadow-[0_-6px_18px_rgba(0,0,0,0.06)]">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleCreateOrUpdateCard()}
            className="min-h-[46px] w-full rounded-xl btn-festive font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Saving card...' : editingCard ? 'Save changes' : 'Get my link'}</span>
          </button>
        </div>
      )}

      <LoginGateSheet
        open={showLoginGate}
        onClose={() => setShowLoginGate(false)}
        onSignedIn={(signedInUser) => handleCreateOrUpdateCard(signedInUser)}
      />

      {showFullPreview && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Full 3D card preview"
        >
          <EnvelopeCardExperience
            template={template}
            toName={draft.toName || 'Friend'}
            fromName={draft.fromName || 'Me'}
            message={draft.message || template.messages[0]}
            customTitle={draft.customTitle}
            customParticles={draft.customParticles}
            customPaletteKey={draft.customPaletteKey}
            isPreview
            onClosePreview={() => setShowFullPreview(false)}
            onMakeOwn={() => setShowFullPreview(false)}
            onSayThankYou={() => setShowFullPreview(false)}
          />
        </div>
      )}

      {sendCard && (
        <SendSheet
          card={sendCard}
          onClose={() => setSendCard(null)}
          onSentRecorded={(channel: SentChannel) => {
            setSendCard((prev) => (prev ? { ...prev, sentVia: channel, sentAt: new Date().toISOString() } : prev));
          }}
          onOpenMyCards={() => {
            setSendCard(null);
            onNavigate('/my-cards');
          }}
        />
      )}
    </div>
  );
}
