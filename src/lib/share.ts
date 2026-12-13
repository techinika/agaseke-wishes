export function buildCardShareText(toName: string, link: string): string {
  const cleanTo = toName.trim();
  return `Hi ${cleanTo}, I made you a card. Open it here: ${link}`;
}

export function buildWhatsAppUrl(toName: string, link: string): string {
  const text = buildCardShareText(toName, link);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildMailtoUrl(
  toName: string,
  fromName: string,
  link: string,
  recipientEmail?: string
): string {
  const cleanEmail = (recipientEmail || '').trim();
  const subject = `A card for ${toName.trim()} from ${fromName.trim()}`;
  const body = `${buildCardShareText(toName, link)}\n\nSent with Agaseke Wishes`;
  const target = cleanEmail ? encodeURIComponent(cleanEmail) : '';
  return `mailto:${target}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function getPublicCardUrl(cardId: string, origin?: string): string {
  const base = (origin || (typeof window !== 'undefined' ? window.location.origin : 'https://wishes.agaseke.me')).replace(
    /\/$/,
    ''
  );
  return `${base}/c/${encodeURIComponent(cardId)}`;
}
