const BOT_PATTERNS = [
  'whatsapp',
  'facebookexternalhit',
  'facebot',
  'slackbot',
  'twitterbot',
  'googlebot',
  'bingbot',
  'linkedinbot',
  'telegrambot',
  'discordbot',
  'applebot',
  'pinterest',
  'embedly',
  'quora link preview',
  'outbrain',
  'vkshare',
  'w3c_validator',
  'headlesschrome',
  'crawler',
  'spider',
  'bot/',
  'preview',
];

export function isBotUserAgent(userAgent: string | undefined | null): boolean {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  return BOT_PATTERNS.some((pattern) => ua.includes(pattern));
}

export function detectTrafficSource(
  userAgent: string | undefined | null,
  referrer: string | undefined | null
): 'whatsapp' | 'other' {
  const ua = (userAgent || '').toLowerCase();
  const ref = (referrer || '').toLowerCase();
  if (ua.includes('whatsapp') || ref.includes('whatsapp') || ref.includes('wa.me')) {
    return 'whatsapp';
  }
  return 'other';
}

export function detectDeviceType(userAgent: string | undefined | null): 'mobile' | 'desktop' {
  const ua = (userAgent || '').toLowerCase();
  if (/android|iphone|ipad|ipod|mobile|blackberry|iemobile|opera mini/.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}
