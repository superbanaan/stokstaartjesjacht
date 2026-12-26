// Security Rules Verification Cases for /leaderboard/{entryId}
// Matches the 12 adversarial payloads defined in security_spec.md.
export interface RuleTestCase {
  name: string;
  collection: string;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  payloadSummary: string;
}

export const LEADERBOARD_SECURITY_TESTS: RuleTestCase[] = [
  { name: 'Unauthenticated create', collection: '/leaderboard/u1', expected: 'PERMISSION_DENIED', payloadSummary: 'auth = null' },
  { name: 'Unverified email create', collection: '/leaderboard/u1', expected: 'PERMISSION_DENIED', payloadSummary: 'email_verified = false' },
  { name: 'Doc ID spoofing', collection: '/leaderboard/u2', expected: 'PERMISSION_DENIED', payloadSummary: 'auth.uid = u1, entryId = u2' },
  { name: 'Body uid spoofing', collection: '/leaderboard/u1', expected: 'PERMISSION_DENIED', payloadSummary: 'auth.uid = u1, data.uid = u2' },
  { name: 'Shadow field injection', collection: '/leaderboard/u1', expected: 'PERMISSION_DENIED', payloadSummary: 'extra field isAdmin: true' },
  { name: 'Score out of range', collection: '/leaderboard/u1', expected: 'PERMISSION_DENIED', payloadSummary: 'score: 99999999999' },
  { name: 'Level out of range', collection: '/leaderboard/u1', expected: 'PERMISSION_DENIED', payloadSummary: 'highestLevel: 999' },
  { name: 'Invalid heroId enum', collection: '/leaderboard/u1', expected: 'PERMISSION_DENIED', payloadSummary: 'heroId: hacked_god' },
  { name: 'Client timestamp forgery', collection: '/leaderboard/u1', expected: 'PERMISSION_DENIED', payloadSummary: 'updatedAt != request.time' },
  { name: 'Long doc ID poisoning', collection: '/leaderboard/' + 'a'.repeat(200), expected: 'PERMISSION_DENIED', payloadSummary: 'id.size() > 128' },
  { name: 'Cross-user delete', collection: '/leaderboard/u2', expected: 'PERMISSION_DENIED', payloadSummary: 'auth.uid = u1 deleting u2' },
  { name: 'Unbounded list query', collection: '/leaderboard', expected: 'PERMISSION_DENIED', payloadSummary: 'limit > 50' },
];
