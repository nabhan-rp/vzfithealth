import assert from 'node:assert/strict';
import test from 'node:test';
import type { D1DatabaseLike, FitHealthD1Env } from './d1Router';
import {
  queryReadOnlyUserSummary,
  resolveSummaryServiceId,
  verifyInternalRpcSecretHeader,
} from './internalUserSummary';
import { deriveSsoOwnerKey } from './vzAccountsAuth';

interface MockTableRow {
  actor_key: string;
  created_at?: string;
  logged_at?: string;
  last_synced_at?: string;
  saved_at?: string;
  connected?: number;
  sensitive_note?: string;
}

function createMockReadOnlyD1(tables: Record<string, MockTableRow[]>) {
  const executedQueries: string[] = [];

  const db: D1DatabaseLike = {
    prepare(sql: string) {
      executedQueries.push(sql);
      let boundValues: unknown[] = [];

      const stmt = {
        bind(...values: unknown[]) {
          boundValues = values;
          return stmt;
        },
        async run() {
          throw new Error('Write run() MUST NOT be called on read-only user-summary path');
        },
        async all<T = Record<string, unknown>>() {
          return { results: [] as T[] };
        },
        async first<T = Record<string, unknown>>() {
          const tableMatch = sql.match(/FROM\s+([a-z0-9_]+)/i);
          const tableName = tableMatch ? tableMatch[1] : '';
          const rows = tables[tableName] ?? [];
          const keySet = new Set(boundValues.map((v) => String(v)));

          let matched = rows.filter((r) => keySet.has(r.actor_key));
          if (/connected\s*=\s*1/i.test(sql)) {
            matched = matched.filter((r) => r.connected === 1);
          }

          const timestamps = matched
            .map((r) => r.created_at || r.logged_at || r.last_synced_at || r.saved_at || null)
            .filter((t): t is string => Boolean(t))
            .sort();

          const lastAt = timestamps.length > 0 ? timestamps[timestamps.length - 1] : null;
          return {
            cnt: matched.length,
            last_at: lastAt,
          } as unknown as T;
        },
      };

      return stmt;
    },
  };

  return { db, executedQueries };
}

test('verifyInternalRpcSecretHeader validates X-VZ-Internal-Secret strictly in constant time', () => {
  const env: FitHealthD1Env = { INTERNAL_RPC_SECRET: 'vz-rpc-shared-secret-998877' };
  assert.equal(verifyInternalRpcSecretHeader('vz-rpc-shared-secret-998877', env), true);
  assert.equal(verifyInternalRpcSecretHeader('vz-rpc-shared-secret-000000', env), false);
  assert.equal(verifyInternalRpcSecretHeader(null, env), false);
  assert.equal(verifyInternalRpcSecretHeader('anything', { INTERNAL_RPC_SECRET: '' }), false);
});

test('resolveSummaryServiceId maps fit/health serviceId and domains accurately', () => {
  assert.equal(resolveSummaryServiceId({ serviceIdParam: 'fit' }), 'fit');
  assert.equal(resolveSummaryServiceId({ serviceIdParam: 'health' }), 'health');
  assert.equal(resolveSummaryServiceId({ domainParam: 'health.vz.gay' }), 'health');
  assert.equal(resolveSummaryServiceId({ domainParam: 'fit.vz.gay' }), 'fit');
  assert.equal(resolveSummaryServiceId({ serviceIdParam: 'unknown' }), null);
});

test('queryReadOnlyUserSummary aggregates both legacy Auth0 and new VZ Fit records read-only', async () => {
  const legacyFitKey = deriveSsoOwnerKey('auth0|legacy_user_1', 'fit');
  const newFitKey = deriveSsoOwnerKey('vzu_user_1', 'fit');
  const otherUserKey = deriveSsoOwnerKey('vzu_other_user', 'fit');

  const fitMock = createMockReadOnlyD1({
    workout_logs: [
      { actor_key: legacyFitKey, created_at: '2026-11-10T07:00:00.000Z' },
      { actor_key: newFitKey, created_at: '2026-12-08T06:30:00.000Z' },
      { actor_key: otherUserKey, created_at: '2026-12-09T09:00:00.000Z' },
    ],
    bmi_logs: [{ actor_key: legacyFitKey, created_at: '2026-11-12T08:00:00.000Z' }],
    meal_logs: [{ actor_key: 'runner@vz.gay', logged_at: '2026-12-07T12:00:00.000Z' }],
    fitness_connectors: [
      { actor_key: newFitKey, connected: 1, last_synced_at: '2026-12-09T05:15:00.000Z' },
      { actor_key: legacyFitKey, connected: 0, last_synced_at: '2026-10-01T00:00:00.000Z' },
    ],
  });

  const summary = await queryReadOnlyUserSummary({
    serviceId: 'fit',
    identity: {
      vzSub: 'vzu_user_1',
      legacyAuth0Sub: 'auth0|legacy_user_1',
      primaryEmail: 'runner@example.com',
      vzMail: 'runner@vz.gay',
    },
    env: { DB_FIT: fitMock.db },
  });

  assert.equal(summary.serviceId, 'fit');
  assert.equal(summary.hasActivity, true);
  assert.equal(summary.summaryId, '4 catatan kebugaran tercatat');
  assert.equal(summary.summaryEn, '4 fitness logs recorded');
  assert.deepEqual(summary.highlights, [
    { labelId: 'Catatan aktivitas', labelEn: 'Activity logs', value: '4' },
    { labelId: 'Target aktif', labelEn: 'Active goals', value: '2' },
  ]);
  assert.equal(summary.lastActivityAt, '2026-12-09T05:15:00.000Z');
  assert.equal(
    fitMock.executedQueries.every((q) => /^SELECT\s+/i.test(q.trim())),
    true
  );
});

test('queryReadOnlyUserSummary for health returns only aggregate counts and never leaks sensitive medical notes', async () => {
  const healthKey = deriveSsoOwnerKey('vzu_patient_1', 'health');
  const sensitiveMedicalText = 'DIAGNOSIS_RAHASIA_HIPERTENSI_TEKANAN_160_100';

  const healthMock = createMockReadOnlyD1({
    wellness_checkins: [
      {
        actor_key: healthKey,
        created_at: '2026-12-08T21:00:00.000Z',
        sensitive_note: sensitiveMedicalText,
      },
      {
        actor_key: 'patient@vz.gay',
        created_at: '2026-12-09T07:45:00.000Z',
        sensitive_note: sensitiveMedicalText,
      },
    ],
    recovery_timeline_posts: [
      {
        actor_key: healthKey,
        created_at: '2026-12-06T10:00:00.000Z',
        sensitive_note: sensitiveMedicalText,
      },
    ],
    saved_health_feeds: [
      {
        actor_key: healthKey,
        saved_at: '2026-12-07T08:00:00.000Z',
      },
    ],
  });

  const summary = await queryReadOnlyUserSummary({
    serviceId: 'health',
    identity: {
      vzSub: 'vzu_patient_1',
      vzMail: 'patient@vz.gay',
    },
    env: { DB_HEALTH: healthMock.db },
  });

  assert.equal(summary.serviceId, 'health');
  assert.equal(summary.hasActivity, true);
  assert.equal(summary.summaryId, '3 catatan kesehatan tercatat');
  assert.equal(summary.summaryEn, '3 health check-ins recorded');
  assert.deepEqual(summary.highlights, [
    { labelId: 'Catatan aktivitas', labelEn: 'Activity logs', value: '3' },
    { labelId: 'Target aktif', labelEn: 'Active goals', value: '2' },
  ]);
  assert.equal(summary.lastActivityAt, '2026-12-09T07:45:00.000Z');

  const serialized = JSON.stringify(summary);
  assert.equal(serialized.includes(sensitiveMedicalText), false);
  assert.equal(serialized.includes('DIAGNOSIS'), false);
});
