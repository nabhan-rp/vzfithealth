import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveSsoOwnerKey,
  extractBearerToken,
  getSubdomainSessionOptInKey,
  sanitizeSsoReturnTo,
  shouldRestoreSubdomainSession,
} from './auth0Config';
import { mergeGuestBmiIntoAccount } from './localBmiIdb';
import {
  SEED_BMI_HISTORY,
  SEED_CONNECTORS,
  SEED_LOGGED_MEALS,
  SEED_RECOVERY_TIMELINE,
  SEED_SPORTS_TIMELINE,
  SEED_WELLNESS_CHECKINS,
  SEED_WORKOUTS,
} from './seedData';
import type { BmiLogEntry } from './types';

test('Subdomain Auth0 opt-in guard isolates fit.vz.gay from health.vz.gay with no cross-subdomain auto-login', () => {
  assert.notEqual(getSubdomainSessionOptInKey('fit'), getSubdomainSessionOptInKey('health'));

  // Opening health.vz.gay with no opt-in flag and no OAuth callback must NOT restore/auto-login
  assert.equal(
    shouldRestoreSubdomainSession({ hasOAuthCallbackParams: false, subdomainOptInFlag: null }),
    false
  );

  // Explicit opt-in on that subdomain restores session
  assert.equal(
    shouldRestoreSubdomainSession({ hasOAuthCallbackParams: false, subdomainOptInFlag: '1' }),
    true
  );

  // Returning from Auth0 Universal Login callback restores session
  assert.equal(
    shouldRestoreSubdomainSession({ hasOAuthCallbackParams: true, subdomainOptInFlag: null }),
    true
  );
});

test('sanitizeSsoReturnTo strips OAuth params and rejects external redirect targets', () => {
  const origin = 'https://fit.vz.gay';
  assert.equal(
    sanitizeSsoReturnTo('/?portal=fit&code=abc&state=xyz&error=access_denied', origin),
    '/?portal=fit'
  );
  assert.equal(sanitizeSsoReturnTo('https://evil.example/phish', origin), '/');
  assert.equal(sanitizeSsoReturnTo('//evil.example/phish', origin), '/');
  assert.equal(sanitizeSsoReturnTo('javascript:alert(1)', origin), '/');
});

test('mergeGuestBmiIntoAccount binds local IndexedDB guest BMI records to Auth0 sub and deduplicates', () => {
  const guestLogs: BmiLogEntry[] = [
    {
      id: 'bmi-guest-1',
      recordedAt: '2026-12-05',
      weightKg: 68.5,
      heightCm: 172,
      bmi: 23.2,
      standard: 'asia_pacific',
      category: 'overweight',
      note: 'Tamu pagi',
    },
    {
      id: 'bmi-dup',
      recordedAt: '2026-12-04',
      weightKg: 69.0,
      heightCm: 172,
      bmi: 23.3,
      standard: 'asia_pacific',
      category: 'overweight',
    },
  ];
  const accountLogs: BmiLogEntry[] = [
    {
      id: 'bmi-dup',
      recordedAt: '2026-12-04',
      weightKg: 69.0,
      heightCm: 172,
      bmi: 23.3,
      standard: 'asia_pacific',
      category: 'overweight',
      note: 'Sudah di akun',
    },
  ];

  const ownerKey = deriveSsoOwnerKey('auth0|user-12345', 'fit');
  const result = mergeGuestBmiIntoAccount(
    guestLogs,
    accountLogs,
    ownerKey,
    '2026-12-05T12:00:00.000Z'
  );

  assert.equal(result.migratedCount, 1);
  assert.equal(result.merged.length, 2);
  assert.equal(result.merged[0].id, 'bmi-guest-1');
  assert.equal(result.merged[0].boundFromGuest, true);
  assert.equal(result.merged[0].ownerSub, ownerKey);
  assert.equal(result.merged[1].note, 'Sudah di akun');
});

test('extractBearerToken validates Bearer header format strictly', () => {
  assert.equal(extractBearerToken(null), null);
  assert.equal(extractBearerToken('Basic abc123456789012345'), null);
  assert.equal(extractBearerToken('Bearer short'), null);
  assert.equal(
    extractBearerToken('Bearer valid_token_1234567890_abcdef'),
    'valid_token_1234567890_abcdef'
  );
});

test('Production seed collections start completely empty and connectors start disconnected', () => {
  assert.equal(SEED_BMI_HISTORY.length, 0);
  assert.equal(SEED_WORKOUTS.length, 0);
  assert.equal(SEED_LOGGED_MEALS.length, 0);
  assert.equal(SEED_SPORTS_TIMELINE.length, 0);
  assert.equal(SEED_RECOVERY_TIMELINE.length, 0);
  assert.equal(SEED_WELLNESS_CHECKINS.length, 0);
  assert.ok(SEED_CONNECTORS.length > 0);
  assert.equal(
    SEED_CONNECTORS.every((c) => c.connected === false && c.syncedActivitiesCount === 0),
    true
  );
});
