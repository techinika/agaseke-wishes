import { useMemo, useState } from 'react';
import { ArrowUpRight, MailOpen, PartyPopper, Wand2 } from 'lucide-react';
import { APP_CONFIG, getAgasekeUrl } from '../config/app';
import { OCCASION_FILTERS, TEMPLATES, getTemplateById } from '../templates/data';
import { CardCover } from '../components/CardCover';
import type { Occasion } from '../types/card';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const FAQS = [
  {
    q: 'Is it free?',
    a: 'Yes, creating and sending cards is free.',
  },
  {
    q: 'Do recipients need an account?',
    a: 'No. Anyone with your link opens the 3D card right away.',
  },
  {
    q: 'Who can see my card?',
    a: 'Only people you share the link with.',
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const [occasion, setOccasion] = useState<'all' | Occasion>('all');

  const filteredTemplates = useMemo(() => {
    if (occasion === 'all') return TEMPLATES;
    return TEMPLATES.filter((t) => t.occasion === occasion || t.secondaryOccasion === occasion);
  }, [occasion]);

  return (
    <div>
      {/* Hero */}
      <section className="py-10 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-agaseke-red">
              Agaseke · Kigali, Rwanda
            </p>
            <h1
              className="mt-2.5 text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.08] text-ink dark:text-cream"
              style={{ fontFamily: 'var(--font-serif)', textWrap: 'balance' }}
            >
              {APP_CONFIG.appName}
            </h1>
            <p className="mt-3 text-base sm:text-lg text-zinc-700 dark:text-zinc-300 max-w-lg leading-relaxed">
              Send free 3D greeting cards for birthdays, weddings, family love, holidays, and everyday wishes. Customize the title, colors, and confetti, then share a private envelope link.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/new')}
                className="min-h-[48px] px-6 py-3 rounded-xl btn-festive font-semibold text-base inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Wand2 className="w-4 h-4" />
                <span>Make a card</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/my-cards')}
                className="min-h-[48px] px-5 py-3 rounded-xl btn-festive-outline text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <MailOpen className="w-4 h-4 text-agaseke-red" />
                <span>My cards</span>
              </button>
            </div>
          </div>

          {/* Hero Visual Anchor: Featured Cards Fan */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative w-full max-w-[320px] h-[330px]">
              <button
                type="button"
                onClick={() => onNavigate('/new?template=bday-candles')}
                className="absolute right-0 top-6 w-48 aspect-[3/4] rounded-2xl overflow-hidden shadow-xl border border-white/25 rotate-6 hover:rotate-3 transition-transform focus-visible:outline-2 focus-visible:outline-agaseke-red"
                aria-label="Design Golden Birthday card"
              >
                <CardCover template={getTemplateById('bday-candles')} toName="Family" className="w-full h-full" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/new?template=love-forever')}
                className="absolute left-0 top-0 w-52 aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl border border-white/30 -rotate-3 hover:rotate-0 transition-transform focus-visible:outline-2 focus-visible:outline-agaseke-red"
                aria-label="Design Deeply Yours I love you card"
              >
                <CardCover template={getTemplateById('love-forever')} toName="Aline" className="w-full h-full" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Three Simple Steps */}
      <section className="py-10 sm:py-12 bg-[#F7EBDC]/80 dark:bg-zinc-900/55">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow-xs">
            <h2 className="text-base font-bold">01. Pick a card</h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
              {TEMPLATES.length} designs in English and Kinyarwanda.
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow-xs">
            <h2 className="text-base font-bold">02. Make it yours</h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
              Edit the cover title, colors, confetti, and note.
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow-xs">
            <h2 className="text-base font-bold">03. Share &amp; track</h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
              Send on WhatsApp or email and see when it opens.
            </p>
          </div>
        </div>
      </section>

      {/* Template Gallery */}
      <section id="templates" className="py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Card templates</h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 tabular-nums">
              {filteredTemplates.length} {filteredTemplates.length === 1 ? 'design' : 'designs'}
            </p>
          </div>

          <div
            className="mt-4 flex items-center gap-1.5 overflow-x-auto sm:flex-wrap no-scrollbar pb-1"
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

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onNavigate(`/new?template=${encodeURIComponent(tpl.id)}`)}
                className="group text-left rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 overflow-hidden hover:shadow-lg transition-shadow focus-visible:outline-2 focus-visible:outline-agaseke-red"
              >
                <div className="aspect-[3/4] w-full overflow-hidden">
                  <CardCover
                    template={tpl}
                    className="w-full h-full group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold truncate">{tpl.name}</p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 capitalize mt-0.5">
                    {tpl.occasion === 'thanks'
                      ? 'Say thank you'
                      : tpl.occasion === 'wishes'
                      ? 'Best wishes'
                      : tpl.occasion === 'wedding'
                      ? 'Wedding day'
                      : tpl.occasion}{' '}
                    · {tpl.locale.toUpperCase()}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Why Agaseke Strip */}
      <section className="py-6 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-ink text-cream dark:bg-zinc-900 border border-white/10 p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-lg">
              <p className="text-yellow text-xs font-semibold">Kigali, Rwanda</p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight">Built by Agaseke</h2>
              <p className="mt-1.5 text-sm text-zinc-300">
                Creators in Rwanda get paid directly by their fans via MoMo, Airtel Money, and cards.
              </p>
            </div>
            <a
              href={getAgasekeUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-5 py-3 rounded-xl bg-yellow text-ink font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
            >
              <span>Visit agaseke.me</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-12 sm:py-16 bg-[#F7EBDC]/60 dark:bg-zinc-900/40 mt-4">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Questions</h2>
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow-xs"
              >
                <h3 className="text-base font-semibold">{item.q}</h3>
                <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">{item.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => onNavigate('/new')}
              className="min-h-[48px] px-6 py-3 rounded-xl btn-festive font-semibold text-sm inline-flex items-center gap-2"
            >
              <PartyPopper className="w-4 h-4" />
              <span>Make your first card</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
