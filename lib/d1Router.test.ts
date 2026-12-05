import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureServiceD1Schema, resolveServiceD1, type D1DatabaseLike } from './d1Router';

function createMockD1(): { db: D1DatabaseLike; executedSql: string[] } {
  const executedSql: string[] = [];
  const db: D1DatabaseLike = {
    prepare(query: string) {
      return {
        bind() {
          return this;
        },
        async run() {
          executedSql.push(query);
          return { success: true };
        },
        async all() {
          return { results: [] };
        },
        async first() {
          return null;
        },
      };
    },
  };
  return { db, executedSql };
}

test('resolveServiceD1 strictly isolates fit -> DB_FIT (vz_fit_db) and health -> DB_HEALTH (vz_health_db)', () => {
  const fitMock = createMockD1();
  const healthMock = createMockD1();
  const env = { DB_FIT: fitMock.db, DB_HEALTH: healthMock.db };

  const fitShard = resolveServiceD1(env, 'fit');
  const healthShard = resolveServiceD1(env, 'health');

  assert.equal(fitShard.bindingName, 'DB_FIT');
  assert.equal(fitShard.databaseName, 'vz_fit_db');
  assert.equal(fitShard.db, fitMock.db);

  assert.equal(healthShard.bindingName, 'DB_HEALTH');
  assert.equal(healthShard.databaseName, 'vz_health_db');
  assert.equal(healthShard.db, healthMock.db);
  assert.notEqual(fitShard.db, healthShard.db);
});

test('ensureServiceD1Schema creates isolated tables per DB and memoizes repeated calls', async () => {
  const fitMock = createMockD1();
  const healthMock = createMockD1();

  const fitCount = await ensureServiceD1Schema(fitMock.db, 'fit');
  const healthCount = await ensureServiceD1Schema(healthMock.db, 'health');

  assert.ok(fitCount >= 6);
  assert.ok(healthCount >= 4);
  assert.ok(fitMock.executedSql.some((s) => s.includes('bmi_logs')));
  assert.ok(fitMock.executedSql.some((s) => s.includes('workout_logs')));
  assert.ok(!fitMock.executedSql.some((s) => s.includes('recovery_timeline_posts')));

  assert.ok(healthMock.executedSql.some((s) => s.includes('recovery_timeline_posts')));
  assert.ok(healthMock.executedSql.some((s) => s.includes('wellness_checkins')));
  assert.ok(!healthMock.executedSql.some((s) => s.includes('bmi_logs')));

  // Second call on same DB instance is a no-op
  assert.equal(await ensureServiceD1Schema(fitMock.db, 'fit'), 0);
});
