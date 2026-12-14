export type Occasion =
  | 'wishes'
  | 'birthday'
  | 'wedding'
  | 'friend'
  | 'love'
  | 'thanks'
  | 'family'
  | 'team'
  | 'peace';

export type Locale = 'en' | 'rw' | 'fr';

export type CardStatus = 'ready' | 'deleted';

export type SentChannel = 'whatsapp' | 'email' | 'copied';

export type TemplateArt =
  | 'laurel-crest'
  | 'agaseke-basket'
  | 'floral-bouquet'
  | 'celebration-ribbons'
  | 'birthday-cake'
  | 'wedding-rings'
  | 'sunrise-smile'
  | 'family-embrace'
  | 'rose-crest'
  | 'tree'
  | 'star-house'
  | 'ornament-hearts'
  | 'gift-stars'
  | 'fireworks'
  | 'fireworks-hearts'
  | 'sun-hills'
  | 'lamp-book'
  | 'snowflakes'
  | 'moon-hills'
  | 'olive-branch'
  | 'candle-star';

export type ParticleKind =
  | 'confetti'
  | 'snow'
  | 'gold-sparkles'
  | 'fireworks'
  | 'sun-motes'
  | 'rising-stars'
  | 'petals';

export interface TemplatePalette {
  bg1: string;
  bg2: string;
  ink: string;
  accent: string;
  paper: string;
  envelope: string;
  envelopeFlap: string;
}

export interface FestiveColorTheme {
  key: string;
  label: string;
  palette: TemplatePalette;
}

export interface CardTemplate {
  id: string;
  occasion: Occasion;
  secondaryOccasion?: Occasion;
  name: string;
  frontTitle: string;
  frontSub?: string;
  palette: TemplatePalette;
  art: TemplateArt;
  particles: ParticleKind;
  titleFont: 'script' | 'display';
  messages: string[];
  locale: Locale;
  season: 'christmas' | 'newyear' | 'yearend' | 'anytime';
}

export interface CardFlags {
  reported: boolean;
  hidden: boolean;
}

export interface CardRecord {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail?: string;
  templateId: string;
  occasion: Occasion;
  toName: string;
  fromName: string;
  message: string;
  customTitle?: string;
  customParticles?: ParticleKind;
  customPaletteKey?: string;
  locale: Locale;
  status: CardStatus;
  sentVia: SentChannel | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
  viewCount: number;
  firstViewedAt: string | null;
  lastViewedAt: string | null;
  flags: CardFlags;
}

export interface GuestDraft {
  draftId: string;
  templateId: string;
  toName: string;
  fromName: string;
  message: string;
  customTitle?: string;
  customParticles?: ParticleKind;
  customPaletteKey?: string;
  locale: Locale;
  updatedAt: number;
  claimedCardId?: string;
}

export interface CardTelemetry {
  cardId: string;
  viewCount: number;
  firstViewedAt: string | null;
  lastViewedAt: string | null;
  reported: boolean;
  hidden: boolean;
  sentVia?: SentChannel | null;
  sentAt?: string | null;
}

export interface AdminAuditEntry {
  id: string;
  adminUid: string;
  adminEmail: string;
  cardId: string;
  action: 'reveal_message' | 'hide_card' | 'unhide_card' | 'delete_card';
  reason: string;
  createdAt: string;
}

export interface DailyMetricPoint {
  date: string;
  cardsCreated: number;
  cardsSent: number;
  cardViews: number;
}

export interface CardReportRecord {
  id: string;
  cardId: string;
  reason: string;
  status: 'open' | 'reviewed' | 'dismissed';
  createdAt: string;
}
