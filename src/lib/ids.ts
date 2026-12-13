// 32-character alphabet excluding look-alike characters (0, O, 1, l, I)
export const CARD_ID_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const CARD_ID_LENGTH = 12;

export function generateCardId(length: number = CARD_ID_LENGTH): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('Cryptographically secure random source unavailable.');
  }

  let result = '';
  for (let i = 0; i < length; i++) {
    result += CARD_ID_ALPHABET[bytes[i] % CARD_ID_ALPHABET.length];
  }
  return result;
}

export function isValidCardId(id: string): boolean {
  if (typeof id !== 'string') return false;
  if (id.length < 10 || id.length > 12) return false;
  return /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz]+$/.test(id);
}
