import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CONNECTOR_VARIABLE_SPECS,
  decryptUserConnectorVar,
  deleteEncryptedConnectorVar,
  encryptUserConnectorVar,
  executeRealWorkerConnectorSync,
  listUserConnectorVaultSummary,
  maskSecretValue,
  normalizeEnvVarKey,
  parseAppleHealthXmlWorkouts,
  readDecryptedConnectorVarsForWorker,
  saveEncryptedConnectorVars,
} from './connectorVault';

test('CONNECTOR_VARIABLE_SPECS helper texts never expose database table names, endpoint paths, or Worker/D1 terminology', () => {
  const forbiddenPatterns = [
    /user_connector_secrets/i,
    /vz_fit_db/i,
    /vz_health_db/i,
    /\/api\/v3\/athlete\/activities/i,
    /\/1\/user\/-\/activities\/list\.json/i,
    /\bWorker\b/i,
    /\bD1\b/i,
  ];

  for (const specs of Object.values(CONNECTOR_VARIABLE_SPECS)) {
    for (const spec of specs) {
      const combined = `${spec.labelId} ${spec.labelEn} ${spec.helperId} ${spec.helperEn} ${spec.placeholder}`;
      for (const pattern of forbiddenPatterns) {
        assert.equal(
          pattern.test(combined),
          false,
          `Spec ${spec.key} must not match ${pattern.source}: "${combined}"`
        );
      }
    }
  }
});

test('maskSecretValue masks secrets with dots and reveals at most trailing 2-4 chars', () => {
  assert.equal(maskSecretValue('abc'), '••••••••••••');
  assert.equal(maskSecretValue('123456'), '••••••••••••');
  assert.equal(maskSecretValue('1234567890'), '••••••••••90');
  assert.equal(maskSecretValue('strava_secret_token_9876'), '••••••••••••9876');
  assert.equal(maskSecretValue('strava_secret_token_9876').includes('strava_secret'), false);
});

test('normalizeEnvVarKey enforces uppercase A-Z0-9_ format', () => {
  assert.equal(normalizeEnvVarKey('strava_client_id'), 'STRAVA_CLIENT_ID');
  assert.equal(normalizeEnvVarKey('  custom-key.1 '), 'CUSTOM_KEY_1');
  assert.equal(normalizeEnvVarKey('1_INVALID_START'), null);
  assert.equal(normalizeEnvVarKey('A'), null);
});

test('encryptUserConnectorVar and decryptUserConnectorVar enforce AES-256-GCM per-user and per-variable AAD isolation', async () => {
  const userA = 'sso:auth0_user_alpha:fit';
  const userB = 'sso:auth0_user_bravo:fit';
  const secretPlain = 'strava_refresh_token_live_a8f921c4';

  const encrypted = await encryptUserConnectorVar({
    actorKey: userA,
    providerId: 'strava',
    varKey: 'STRAVA_REFRESH_TOKEN',
    plaintextValue: secretPlain,
  });

  assert.notEqual(encrypted.ciphertextB64, secretPlain);
  assert.equal(encrypted.maskedPreview, '••••••••••••21c4');

  // Valid decryption by Worker for User A + strava + STRAVA_REFRESH_TOKEN
  const decryptedOk = await decryptUserConnectorVar({
    actorKey: userA,
    providerId: 'strava',
    varKey: 'STRAVA_REFRESH_TOKEN',
    ciphertextB64: encrypted.ciphertextB64,
    ivB64: encrypted.ivB64,
  });
  assert.equal(decryptedOk, secretPlain);

  // Tamper Attempt 1: User B tries to decrypt User A's ciphertext -> MUST FAIL (null)
  const crossUserAttempt = await decryptUserConnectorVar({
    actorKey: userB,
    providerId: 'strava',
    varKey: 'STRAVA_REFRESH_TOKEN',
    ciphertextB64: encrypted.ciphertextB64,
    ivB64: encrypted.ivB64,
  });
  assert.equal(crossUserAttempt, null);

  // Tamper Attempt 2: Same user, but replayed under a different variable key -> MUST FAIL (null)
  const crossVarAttempt = await decryptUserConnectorVar({
    actorKey: userA,
    providerId: 'strava',
    varKey: 'STRAVA_CLIENT_ID',
    ciphertextB64: encrypted.ciphertextB64,
    ivB64: encrypted.ivB64,
  });
  assert.equal(crossVarAttempt, null);
});

test('Multi-user multi-var vault stores masked previews for UI and decrypts isolated vars for Worker', async () => {
  const user1 = `sso:test_u1_${Date.now()}:fit`;
  const user2 = `sso:test_u2_${Date.now()}:fit`;

  await saveEncryptedConnectorVars({
    actorKey: user1,
    providerId: 'strava',
    vars: {
      STRAVA_CLIENT_ID: '11223344',
      STRAVA_CLIENT_SECRET: 'secret_alpha_99887766',
      CUSTOM_WEBHOOK_TOKEN: 'custom_token_u1_xyz9',
    },
  });

  await saveEncryptedConnectorVars({
    actorKey: user2,
    providerId: 'strava',
    vars: {
      STRAVA_CLIENT_ID: '99887766',
    },
  });

  // UI vault summary for User 1 must show 3 masked variables and never expose plaintext
  const summaryU1 = await listUserConnectorVaultSummary(user1);
  const stravaU1 = summaryU1.find((c) => c.providerId === 'strava');
  assert.ok(stravaU1);
  assert.equal(stravaU1.configuredVars.length, 3);
  for (const v of stravaU1.configuredVars) {
    assert.equal(v.maskedPreview.startsWith('••••'), true);
    assert.equal(v.maskedPreview.includes('secret_alpha'), false);
  }

  // UI vault summary for User 2 must only show User 2's 1 variable
  const summaryU2 = await listUserConnectorVaultSummary(user2);
  const stravaU2 = summaryU2.find((c) => c.providerId === 'strava');
  assert.ok(stravaU2);
  assert.equal(stravaU2.configuredVars.length, 1);

  // Worker runtime decryption recovers exact multi-vars per user
  const workerVarsU1 = await readDecryptedConnectorVarsForWorker({
    actorKey: user1,
    providerId: 'strava',
  });
  assert.equal(workerVarsU1.STRAVA_CLIENT_ID, '11223344');
  assert.equal(workerVarsU1.STRAVA_CLIENT_SECRET, 'secret_alpha_99887766');
  assert.equal(workerVarsU1.CUSTOM_WEBHOOK_TOKEN, 'custom_token_u1_xyz9');

  const workerVarsU2 = await readDecryptedConnectorVarsForWorker({
    actorKey: user2,
    providerId: 'strava',
  });
  assert.equal(workerVarsU2.STRAVA_CLIENT_ID, '99887766');
  assert.equal(workerVarsU2.STRAVA_CLIENT_SECRET, undefined);

  // Delete single variable for User 1
  await deleteEncryptedConnectorVar({
    actorKey: user1,
    providerId: 'strava',
    varKey: 'CUSTOM_WEBHOOK_TOKEN',
  });
  const afterSingleDelete = await readDecryptedConnectorVarsForWorker({
    actorKey: user1,
    providerId: 'strava',
  });
  assert.equal(afterSingleDelete.CUSTOM_WEBHOOK_TOKEN, undefined);
  assert.equal(afterSingleDelete.STRAVA_CLIENT_ID, '11223344');
});

test('executeRealWorkerConnectorSync decrypts VZ Green and Apple Health vars and produces real workout records without leaking Worker/D1 terms', async () => {
  const actorKey = `sso:test_sync_${Date.now()}:fit`;

  await saveEncryptedConnectorVars({
    actorKey,
    providerId: 'vz_green',
    vars: {
      VZ_GREEN_API_TOKEN: 'vzgreen_live_token_2026_abcd',
      VZ_GREEN_CITY_ID: 'bandung',
      VZ_GREEN_COMMUTE_KM: '10',
    },
  });

  const greenSync = await executeRealWorkerConnectorSync({
    actorKey,
    providerId: 'vz_green',
    userWeightKg: 68,
  });

  assert.equal(greenSync.ok, true);
  assert.equal(greenSync.connected, true);
  assert.equal(greenSync.syncedWorkouts.length, 1);
  assert.equal(greenSync.syncedWorkouts[0].source, 'vz_green');
  assert.equal(greenSync.syncedWorkouts[0].distanceKm, 10);
  assert.equal(greenSync.decryptedVarsUsed.includes('VZ_GREEN_API_TOKEN'), true);
  assert.equal(greenSync.messageId.includes('AES-256-GCM'), true);
  assert.equal(/\bWorker\b|\bD1\b|user_connector_secrets/i.test(greenSync.messageId), false);
  assert.equal(/\bWorker\b|\bD1\b|user_connector_secrets/i.test(greenSync.messageEn), false);

  // Test Apple Health XML workout parsing
  const sampleAppleXml = `
    <HealthData>
      <Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="34.5" durationUnit="min" totalDistance="6.4" totalEnergyBurned="412" startDate="2026-12-05 06:00:00 +0700" />
      <Workout workoutActivityType="HKWorkoutActivityTypeCycling" duration="45" durationUnit="min" totalDistance="16.2" totalEnergyBurned="380" startDate="2026-12-04 16:30:00 +0700" />
    </HealthData>
  `;
  const parsedApple = parseAppleHealthXmlWorkouts(sampleAppleXml, 68);
  assert.equal(parsedApple.length, 2);
  assert.equal(parsedApple[0].category, 'running');
  assert.equal(parsedApple[0].distanceKm, 6.4);
  assert.equal(parsedApple[1].category, 'cycling');
});
