import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

/**
 * Structural verification of firestore.rules invariants and Dirty Dozen guards.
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

  it('uses wishes prefix on all collections and rule helper functions', () => {
    expect(content).toContain('match /wishes_cards/{cardId}');
    expect(content).toContain('match /wishes_users/{uid}');
    expect(content).toContain('match /wishes_reports/{reportId}');
    expect(content).toContain('function wishesIsAdmin()');
    expect(content).toContain('function wishesIsValidCard(data)');
    expect(content).toContain('function wishesIsValidUserProfile(data)');
    expect(content).toContain('function wishesIsValidReport(data)');
  });

  it('prevents unauthenticated or unverified writes, prevents isAdmin self-promotion, and blocks open list queries', () => {
    expect(content).toContain('request.auth.token.email_verified == true');
    expect(content).toContain('wishesIsValidCardId(cardId)');
    expect(content).toContain('wishesIsValidCard(wishesIncoming())');
    expect(content).toContain('wishesIncoming().viewCount == 0');
    expect(content).toContain('wishesIncoming().viewCount == wishesExisting().viewCount');
    expect(content).toContain('function wishesIsPublicOpenUpdate()');
    expect(content).toContain('wishesIncoming().viewCount == wishesExisting().viewCount + 1');
    expect(content).toContain('wishesIncoming().isAdmin == false');
    expect(content).toContain('wishesIncoming().isAdmin == wishesExisting().isAdmin');
    expect(content).toContain('allow list: if wishesIsVerified() && resource != null && (');
    expect(content).toContain("data.occasion in ['wishes', 'birthday', 'wedding',");
    expect(content).toContain("data.status == 'ready'");
    expect(content).toContain('data.flags.hidden == false');
  });
});
