import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

/**
 * Structural verification of firestore.rules invariants and Dirty Dozen guards.
 * For full Firebase Emulator runtime evaluation, run with `@firebase/rules-unit-testing`
 * when the local Firestore emulator is started via `firebase emulators:start`.
 */
describe('Firestore security rules invariants', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
  const content = fs.existsSync(rulesPath)
    ? fs.readFileSync(rulesPath, 'utf8')
    : fs.readFileSync(draftPath, 'utf8');

  it('declares rules_version 2 and default-deny catch-all', () => {
    expect(content).toContain("rules_version = '2';");
    expect(content).toContain('match /{document=**}');
    expect(content).toContain('allow read, write: if false;');
  });

  it('prevents unauthenticated or unverified writes and enforces strict card field boundaries', () => {
    expect(content).toContain('request.auth.token.email_verified == true');
    expect(content).toContain('isValidCardId(cardId)');
    expect(content).toContain('isValidCard(incoming())');
    expect(content).toContain('incoming().viewCount == 0');
    expect(content).toContain('incoming().viewCount == existing().viewCount');
  });

  it('prevents open list queries and blocks client writes to admins/{uid}', () => {
    expect(content).toContain('allow list: if isVerified() && (');
    expect(content).toContain('match /admins/{uid}');
    expect(content).toContain('allow list, create, update, delete: if false;');
  });
});
