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

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
