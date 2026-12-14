import type { Locale } from '../types/card';

export interface TranslationMessages {
  navHome: string;
  navMakeCard: string;
  navMyCards: string;
  heroCta: string;
  getMyLink: string;
  previewAsRecipient: string;
  anotherMessage: string;
  sendWhatsApp: string;
  sendEmail: string;
  copyLink: string;
  opened: string;
  notOpenedYet: string;
  tapToOpen: string;
  tapTheCard: string;
  makeYourOwnCard: string;
  sayThankYou: string;
  footerLine: string;
  footerCreatorLink: string;
}

// Ship English fully.
// Kinyarwanda (rw) and French (fr) entries are prepared for review before full rollout.
// REVIEW_NEEDED: Verify Kinyarwanda and French phrasing with native speakers before enabling selector by default.
export const TRANSLATIONS: Record<Locale, TranslationMessages> = {
  en: {
    navHome: 'Home',
    navMakeCard: 'Make a card',
    navMyCards: 'My cards',
    heroCta: 'Make a card',
    getMyLink: 'Get my link',
    previewAsRecipient: 'Preview as recipient',
    anotherMessage: 'Another message',
    sendWhatsApp: 'WhatsApp',
    sendEmail: 'Email',
    copyLink: 'Copy link',
    opened: 'Opened',
    notOpenedYet: 'Not opened yet',
    tapToOpen: 'Tap to open',
    tapTheCard: 'Tap the card',
    makeYourOwnCard: 'Make your own card',
    sayThankYou: 'Say thank you',
    footerLine: 'A gift from Agaseke. Creators in Rwanda get paid by their fans at agaseke.me.',
    footerCreatorLink: 'Are you a creator? Get paid by your fans',
  },
  rw: {
    // REVIEW_NEEDED: Native Kinyarwanda review required
    navHome: 'Ahabanza',
    navMakeCard: 'Kora ikarita',
    navMyCards: 'Amakarita yanjye',
    heroCta: 'Kora ikarita',
    getMyLink: 'Bona umurongo',
    previewAsRecipient: 'Reba nk’uwakira',
    anotherMessage: 'Ubundi butumwa',
    sendWhatsApp: 'WhatsApp',
    sendEmail: 'Imeyili',
    copyLink: 'Koporora umurongo',
    opened: 'Yafunguwe',
    notOpenedYet: 'Ntarafungurwa',
    tapToOpen: 'Kanda ufungure',
    tapTheCard: 'Kanda ikarita',
    makeYourOwnCard: 'Kora ikarita yawe',
    sayThankYou: 'Vuga murakoze',
    footerLine: 'Impano ya Agaseke. Abahanzi mu Rwanda bishyurwa n’abakunzi babo kuri agaseke.me.',
    footerCreatorLink: 'Uri umuhanzi? Ishyurwa n’abakunzi bawe',
  },
  fr: {
    // REVIEW_NEEDED: Native French review required
    navHome: 'Accueil',
    navMakeCard: 'Créer une carte',
    navMyCards: 'Mes cartes',
    heroCta: 'Créer une carte',
    getMyLink: 'Obtenir mon lien',
    previewAsRecipient: 'Aperçu destinataire',
    anotherMessage: 'Autre message',
    sendWhatsApp: 'WhatsApp',
    sendEmail: 'E-mail',
    copyLink: 'Copier le lien',
    opened: 'Ouverte',
    notOpenedYet: 'Pas encore ouverte',
    tapToOpen: 'Touchez pour ouvrir',
    tapTheCard: 'Touchez la carte',
    makeYourOwnCard: 'Créer votre carte',
    sayThankYou: 'Dire merci',
    footerLine: 'Un cadeau d’Agaseke. Les créateurs au Rwanda reçoivent le soutien de leurs fans sur agaseke.me.',
    footerCreatorLink: 'Vous êtes créateur ? Recevez le soutien de vos fans',
  },
};

export function t(locale: Locale = 'en'): TranslationMessages {
  return TRANSLATIONS[locale] || TRANSLATIONS.en;
}

export interface CardInsidePhrases {
  greetingPrefix: string;
  fallbackRecipient: string;
  closing: string;
}

export function getCardPhrases(locale: Locale = 'en'): CardInsidePhrases {
  if (locale === 'rw') {
    return {
      greetingPrefix: 'Mukundwa',
      fallbackRecipient: 'Nshuti',
      closing: 'N’urukundo rwinshi,',
    };
  }
  if (locale === 'fr') {
    return {
      greetingPrefix: 'Cher(ère)',
      fallbackRecipient: 'Ami(e)',
      closing: 'Chaleureusement,',
    };
  }
  return {
    greetingPrefix: 'Dear',
    fallbackRecipient: 'Friend',
    closing: 'With warmth,',
  };
}
