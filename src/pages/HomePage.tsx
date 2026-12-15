import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Eye,
  MailOpen,
  PartyPopper,
  Search,
  Wand2,
  X,
} from 'lucide-react';
import { getAgasekeUrl } from '../config/app';
import { OCCASION_FILTERS, TEMPLATES, getTemplateById } from '../templates/data';
import { CardCover } from '../components/CardCover';
import type { CardTemplate, Locale, Occasion } from '../types/card';

const EnvelopeCardExperience = lazy(() =>
  import('../components/EnvelopeCardExperience').then((m) => ({
    default: m.EnvelopeCardExperience,
  }))
);

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const FEATURED_HERO_IDS = [
  'bday-candles',
  'wedding-vows',
  'love-forever',
  'wishes-amahirwe',
] as const;

const FAQS = [
  {
    q: 'Is creating and sending cards free?',
    a: 'Yes. Every template, color palette, confetti style, and shareable 3D envelope link is completely free.',
  },
  {
    q: 'Do recipients need an account or app to open a card?',
    a: 'No. Anyone who receives your link can break the wax seal and read your 3D card right away in their browser.',
  },
  {
    q: 'Who can see the card I send?',
    a: 'Only people you share the private link with. Cards are unlisted and blocked from search engine indexing.',
  },
  {
    q: 'Can I install Agaseke Wishes on my phone?',
    a: 'Yes. Use the Install app button in the menu or Add to Home Screen in Safari to save Agaseke Wishes like a native app.',
  },
];

function formatOccasionLabel(occasion: Occasion): string {
  switch (occasion) {
    case 'thanks':
      return 'Thank you';
    case 'wishes':
      return 'Best wishes';
    case 'wedding':
      return 'Wedding';
    case 'birthday':
      return 'Birthday';
    case 'family':
      return 'Family';
    case 'friend':
      return 'Friend';
    case 'love':
      return 'Love';
    case 'team':
      return 'Team';
    case 'peace':
      return 'Peace';
  }
}

function getSampleRecipient(tpl: CardTemplate): string {
  if (tpl.id === 'love-mom') return 'Mom';
  if (tpl.id === 'love-dad') return 'Dad';
  if (tpl.id === 'love-grandpa') return 'Grandpa';
  if (tpl.occasion === 'wedding') return 'Chloé & Eric';
  if (tpl.occasion === 'team') return 'Team';
  if (tpl.locale === 'rw') return 'Inshuti';
  return 'Aline';
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [occasion, setOccasion] = useState<'all' | Occasion>('all');
  const [localeFilter, setLocaleFilter] = useState<'all' | Locale>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [heroIndex, setHeroIndex] = useState(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [previewTemplate, setPreviewTemplate] = useState<CardTemplate | null>(null);

  const heroTemplates = useMemo(
    () => FEATURED_HERO_IDS.map((id) => getTemplateById(id)),
    []
  );

  const activeHeroTemplate = heroTemplates[heroIndex] || heroTemplates[0];
  const secondaryHeroA = heroTemplates[(heroIndex + 1) % heroTemplates.length];
  const secondaryHeroB = heroTemplates[(heroIndex + 2) % heroTemplates.length];

  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return TEMPLATES.filter((tpl) => {
      if (occasion !== 'all' && tpl.occasion !== occasion && tpl.secondaryOccasion !== occasion) {
        return false;
      }
      if (localeFilter !== 'all' && tpl.locale !== localeFilter) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        tpl.name,
        tpl.frontTitle,
        tpl.frontSub || '',
        tpl.occasion,
        tpl.secondaryOccasion || '',
        tpl.locale === 'rw' ? 'kinyarwanda rwanda' : tpl.locale === 'fr' ? 'french' : 'english',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [occasion, localeFilter, searchQuery]);

  useEffect(() => {
    if (!previewTemplate) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPreviewTemplate(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [previewTemplate]);

  const hasActiveFilters = occasion !== 'all' || localeFilter !== 'all' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setOccasion('all');
    setLocaleFilter('all');
    setSearchQuery('');
  };

  const scrollToTemplates = () => {
    const el = document.getElementById('templates');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-12 sm:pt-14 sm:pb-16">
        {/* Soft editorial ambient tint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-[520px] h-[520px] rounded-full opacity-45 dark:opacity-20"
          style={{
            background:
              'radial-gradient(circle at center, rgba(217, 30, 42, 0.16) 0%, rgba(255, 212, 0, 0.09) 45%, transparent 70%)',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Proposition */}
          <div className="lg:col-span-6">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-agaseke-red">
              Agaseke Wishes · Kigali, Rwanda
            </p>
            <h1
              className="mt-3 text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight leading-[1.06] text-ink dark:text-cream"
              style={{ fontFamily: 'var(--font-serif)', textWrap: 'balance' }}
            >
              Send keepsake 3D cards{' '}
              <span className="italic font-normal text-agaseke-red dark:text-[#FF6B70]">
                worth opening.
              </span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-zinc-700 dark:text-zinc-300 max-w-xl leading-relaxed">
              Craft animated greeting cards for birthdays, weddings, family love, and everyday wishes. Personalize the cover, palette, and confetti, then share a private envelope link.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/new')}
                className="min-h-[48px] px-6 py-3 rounded-xl btn-festive font-semibold text-base inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-4 h-4" />
                <span>Make a card</span>
              </button>
              <button
                type="button"
                onClick={scrollToTemplates}
                className="min-h-[48px] px-5 py-3 rounded-xl btn-festive-outline text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 text-ink dark:text-cream"
              >
                <span>Explore {TEMPLATES.length} templates</span>
                <ArrowRight className="w-4 h-4 text-agaseke-red" />
              </button>
            </div>

            <div className="mt-6 pt-5 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              <span>Free to send</span>
              <span aria-hidden="true">·</span>
              <span>English &amp; Kinyarwanda</span>
              <span aria-hidden="true">·</span>
              <span>No recipient account needed</span>
            </div>
          </div>

          {/* Right Focal Anchor: Interactive 3D Card Showcase */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#F4E6D4]/85 dark:bg-zinc-900/85 border border-black/8 dark:border-white/10 p-5 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Interactive spotlight ·{' '}
                  <span className="font-semibold text-ink dark:text-cream">
                    {activeHeroTemplate.name}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(activeHeroTemplate)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/85 dark:bg-zinc-800 border border-black/10 dark:border-white/10 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-agaseke-red/40 transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5 text-agaseke-red" />
                  <span>Preview 3D</span>
                </button>
              </div>

              {/* Card Deck Stage */}
              <div className="relative mt-5 h-[310px] sm:h-[340px] flex items-center justify-center">
                {/* Back-left companion card */}
                <button
                  type="button"
                  onClick={() => setHeroIndex((heroIndex + 1) % heroTemplates.length)}
                  className="hidden sm:block absolute left-3 sm:left-6 top-7 w-40 aspect-[3/4] rounded-2xl overflow-hidden shadow-lg border border-white/25 -rotate-6 opacity-80 hover:opacity-100 hover:-translate-y-1 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-agaseke-red"
                  aria-label={`Select ${secondaryHeroA.name} spotlight`}
                >
                  <CardCover
                    template={secondaryHeroA}
                    toName={getSampleRecipient(secondaryHeroA)}
                    compact
                    className="w-full h-full"
                  />
                </button>

                {/* Back-right companion card */}
                <button
                  type="button"
                  onClick={() => setHeroIndex((heroIndex + 2) % heroTemplates.length)}
                  className="hidden sm:block absolute right-3 sm:right-6 top-9 w-40 aspect-[3/4] rounded-2xl overflow-hidden shadow-lg border border-white/25 rotate-6 opacity-80 hover:opacity-100 hover:-translate-y-1 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-agaseke-red"
                  aria-label={`Select ${secondaryHeroB.name} spotlight`}
                >
                  <CardCover
                    template={secondaryHeroB}
                    toName={getSampleRecipient(secondaryHeroB)}
                    compact
                    className="w-full h-full"
                  />
                </button>

                {/* Center Primary Spotlight Card */}
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(activeHeroTemplate)}
                  className="relative z-10 w-52 sm:w-56 aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl border border-white/35 hover:scale-[1.02] transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-agaseke-red group"
                  aria-label={`Open 3D preview of ${activeHeroTemplate.name}`}
                >
                  <CardCover
                    template={activeHeroTemplate}
                    toName={getSampleRecipient(activeHeroTemplate)}
                    className="w-full h-full"
                  />
                </button>
              </div>

              {/* Quick Occasion Switcher + Customize Action */}
              <div className="mt-4 pt-4 border-t border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {heroTemplates.map((tpl, idx) => {
                    const active = idx === heroIndex;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-ink text-cream dark:bg-cream dark:text-ink font-semibold'
                            : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        {formatOccasionLabel(tpl.occasion)}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(`/new?template=${encodeURIComponent(activeHeroTemplate.id)}`)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold text-agaseke-red dark:text-[#FF787D] hover:bg-agaseke-red/8 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Customize this card</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial 3-Step Flow (Hairline-divided, non-boxy) */}
      <section className="border-y border-black/8 dark:border-white/10 bg-[#F9EFE3]/75 dark:bg-zinc-950/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-black/8 dark:divide-white/10">
          <div className="py-6 md:py-8 md:pr-8 flex items-start gap-4">
            <span
              className="text-3xl font-semibold text-agaseke-red/85 tabular-nums leading-none"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              01
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight">Pick a card</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {TEMPLATES.length} designs for birthdays, weddings, family love, and everyday wishes.
              </p>
            </div>
          </div>

          <div className="py-6 md:py-8 md:px-8 flex items-start gap-4">
            <span
              className="text-3xl font-semibold text-agaseke-red/85 tabular-nums leading-none"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              02
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight">Personalize every detail</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Edit the cover title, palette, confetti effect, and write your message in seconds.
              </p>
            </div>
          </div>

          <div className="py-6 md:py-8 md:pl-8 flex items-start gap-4">
            <span
              className="text-3xl font-semibold text-agaseke-red/85 tabular-nums leading-none"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              03
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight">Share &amp; see opens</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Send your private link on WhatsApp or email and check views inside My cards.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Template Explorer */}
      <section id="templates" className="py-12 sm:py-16 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <h2
                className="text-2xl sm:text-3xl font-semibold tracking-tight"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Card collection
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 tabular-nums">
                Showing {filteredTemplates.length} of {TEMPLATES.length}{' '}
                {TEMPLATES.length === 1 ? 'design' : 'designs'} · Tap any card to customize or preview in 3D
              </p>
            </div>

            {/* Search + Language Filter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="pointer-events-none w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search mom, wedding, birthday..."
                  aria-label="Search card templates"
                  className="w-full min-h-[42px] pl-9 pr-8 py-2 rounded-xl border border-black/12 dark:border-white/15 bg-white dark:bg-zinc-900 text-sm text-ink dark:text-cream placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-agaseke-red/40"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-zinc-500 hover:text-ink dark:hover:text-cream"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div
                className="inline-flex items-center p-1 rounded-xl bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 self-start sm:self-auto"
                role="group"
                aria-label="Filter by language"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'en', label: 'EN' },
                    { id: 'rw', label: 'RW' },
                  ] as const
                ).map((item) => {
                  const active = localeFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLocaleFilter(item.id)}
                      aria-pressed={active}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white dark:bg-zinc-800 text-ink dark:text-cream shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-ink dark:hover:text-cream'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Occasion Tabs */}
          <div
            className="mt-5 flex items-center gap-1.5 overflow-x-auto sm:flex-wrap no-scrollbar pb-1"
            role="tablist"
            aria-label="Filter templates by occasion"
          >
            {OCCASION_FILTERS.map((item) => {
              const active = occasion === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setOccasion(item.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'btn-festive'
                      : 'bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Template Grid or Empty State */}
          {filteredTemplates.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-10 text-center">
              <p className="text-base font-semibold">No matching templates found</p>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                Try clearing your search term or switching back to all occasions and languages.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 min-h-[44px] px-5 py-2 rounded-xl btn-festive text-sm font-semibold"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {filteredTemplates.map((tpl) => (
                <article
                  key={tpl.id}
                  className="group flex flex-col rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg [content-visibility:auto] [contain-intrinsic-size:auto_290px]"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(`/new?template=${encodeURIComponent(tpl.id)}`)}
                    className="text-left focus-visible:outline-2 focus-visible:outline-agaseke-red"
                    aria-label={`Customize ${tpl.name} template`}
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden">
                      <CardCover
                        template={tpl}
                        className="w-full h-full group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </div>
                  </button>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      <h3 className="text-sm font-semibold truncate text-ink dark:text-cream">
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                        {formatOccasionLabel(tpl.occasion)} · {tpl.locale.toUpperCase()}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-black/8 dark:border-white/8 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/new?template=${encodeURIComponent(tpl.id)}`)}
                        className="min-h-[36px] text-xs font-semibold text-agaseke-red dark:text-[#FF787D] hover:underline underline-offset-2 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>Customize</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTemplate(tpl)}
                        aria-label={`Preview ${tpl.name} in 3D`}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg border border-black/10 dark:border-white/12 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Creator Spotlight */}
      <section className="py-6 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-ink text-cream dark:bg-zinc-900 border border-white/10 p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -bottom-16 w-72 h-72 rounded-full opacity-30"
              style={{
                background: 'radial-gradient(circle, rgba(255, 212, 0, 0.65) 0%, transparent 70%)',
              }}
            />
            <div className="relative max-w-xl">
              <p className="text-yellow text-xs font-semibold tracking-wide">
                Kigali, Rwanda · Creator Tools
              </p>
              <h2
                className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Built by Agaseke
              </h2>
              <p className="mt-2 text-sm sm:text-base text-zinc-300 leading-relaxed">
                Creators in Rwanda receive direct support from fans via MTN MoMo, Airtel Money, and cards on Agaseke.
              </p>
            </div>
            <a
              href={getAgasekeUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="relative min-h-[48px] px-5 py-3 rounded-xl bg-yellow text-ink font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
            >
              <span>Visit agaseke.me</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* FAQ Accordion + Quick Start */}
      <section className="py-12 sm:py-16 bg-[#F7EBDC]/60 dark:bg-zinc-900/40 mt-4">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7">
            <h2
              className="text-2xl sm:text-3xl font-semibold tracking-tight"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Common questions
            </h2>
            <div className="mt-5 divide-y divide-black/10 dark:divide-white/10 border-y border-black/10 dark:border-white/10">
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full min-h-[52px] py-4 flex items-center justify-between gap-4 text-left font-semibold text-sm sm:text-base text-ink dark:text-cream hover:text-agaseke-red dark:hover:text-[#FF787D] transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-zinc-500 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-agaseke-red' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 pr-6 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-6 sm:p-8">
            <h3
              className="text-xl sm:text-2xl font-semibold tracking-tight"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Ready to brighten someone&apos;s day?
            </h3>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Start designing a card in under a minute, or revisit cards you have already sent.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/new')}
                className="min-h-[48px] px-5 py-3 rounded-xl btn-festive font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap"
              >
                <PartyPopper className="w-4 h-4" />
                <span>Make your first card</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/my-cards')}
                className="min-h-[48px] px-4 py-3 rounded-xl btn-festive-outline text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <MailOpen className="w-4 h-4 text-agaseke-red" />
                <span>My cards</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live 3D Template Preview Modal */}
      {previewTemplate && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`3D preview of ${previewTemplate.name}`}
        >
          <Suspense
            fallback={
              <div className="min-h-[100dvh] w-full bg-[#0F2242] text-white flex items-center justify-center p-6">
                <p className="text-sm font-medium opacity-80">Opening 3D preview...</p>
              </div>
            }
          >
            <EnvelopeCardExperience
              template={previewTemplate}
              toName={getSampleRecipient(previewTemplate)}
              fromName="Jean-Luc"
              message={previewTemplate.messages[0]}
              customTitle={previewTemplate.frontTitle}
              customParticles={previewTemplate.particles}
              isPreview
              closeLabel="Close preview"
              onMakeOwn={() => {
                const target = `/new?template=${encodeURIComponent(previewTemplate.id)}`;
                setPreviewTemplate(null);
                onNavigate(target);
              }}
              onSayThankYou={() => {
                const target = `/new?template=${encodeURIComponent(previewTemplate.id)}`;
                setPreviewTemplate(null);
                onNavigate(target);
              }}
              onClosePreview={() => setPreviewTemplate(null)}
            />
          </Suspense>
        </div>
      )}
    </div>
  );
}
