import assert from 'node:assert/strict';
import test from 'node:test';
import {
  listUserConnectorVaultSummary,
  readDecryptedConnectorVarsForWorker,
  saveEncryptedConnectorVars,
} from './connectorVault';
import {
  assertReadOnlyUserSelectSql,
  buildUserIdentityCandidates,
  buildVzAuthorizeUrl,
  buildVzLogoutUrl,
  constantTimeEqualString,
  derivePkceChallengeS256,
  deriveSsoOwnerKey,
  encodeBase64Url,
  generatePkceVerifier,
  isAllowedOidcRedirectUri,
  verifyVzBearerToken,
  verifyVzJwtWithJwks,
  type JwkKeyEntry,
} from './vzAccountsAuth';
import type { FitHealthD1Env } from './d1Router';

test('PKCE S256 verifier and challenge comply with RFC 7636 and authorize URL targets accounts.vz.gay', async () => {
  const verifier = generatePkceVerifier(48);
  assert.ok(verifier.length >= 43 && verifier.length <= 128);
  assert.match(verifier, /^[A-Za-z0-9_-]+$/);

  const challenge = await derivePkceChallengeS256(verifier);
  assert.equal(challenge.length, 43);
  assert.match(challenge, /^[A-Za-z0-9_-]+$/);

  const authorizeUrl = buildVzAuthorizeUrl({
    issuer: 'https://accounts.vz.gay',
    clientId: 'vzfithealth',
    redirectUri: 'https://fit.vz.gay/auth/callback',
    state: 'st_123456',
    nonce: 'nn_654321',
    codeChallenge: challenge,
    screenHint: 'signup',
  });

  const parsed = new URL(authorizeUrl);
  assert.equal(parsed.origin, 'https://accounts.vz.gay');
  assert.equal(parsed.pathname, '/oauth/authorize');
  assert.equal(parsed.searchParams.get('response_type'), 'code');
  assert.equal(parsed.searchParams.get('client_id'), 'vzfithealth');
  assert.equal(parsed.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(parsed.searchParams.get('code_challenge'), challenge);
  assert.equal(parsed.searchParams.get('screen_hint'), 'signup');

  const logoutUrl = buildVzLogoutUrl({
    issuer: 'https://accounts.vz.gay',
    clientId: 'vzfithealth',
    postLogoutRedirectUri: 'https://health.vz.gay',
  });
  const parsedLogout = new URL(logoutUrl);
  assert.equal(parsedLogout.origin, 'https://accounts.vz.gay');
  assert.equal(parsedLogout.pathname, '/oauth/logout');
  assert.equal(parsedLogout.searchParams.get('post_logout_redirect_uri'), 'https://health.vz.gay');
});

test('buildUserIdentityCandidates expands vzSub, legacyAuth0Sub, primaryEmail, and vzMail for both portals', () => {
  const candidates = buildUserIdentityCandidates({
    vzSub: 'vzu_abc12345',
    legacyAuth0Sub: 'auth0|legacy999',
    primaryEmail: 'Runner@Example.com',
    vzMail: 'runner@vz.gay',
  });

  assert.deepEqual(candidates.subs, ['vzu_abc12345', 'auth0|legacy999']);
  assert.deepEqual(candidates.emails, ['runner@example.com', 'runner@vz.gay']);
  assert.equal(
    candidates.actorKeysFit.includes(deriveSsoOwnerKey('vzu_abc12345', 'fit')),
    true
  );
  assert.equal(
    candidates.actorKeysFit.includes(deriveSsoOwnerKey('auth0|legacy999', 'fit')),
    true
  );
  assert.equal(candidates.actorKeysFit.includes('runner@vz.gay'), true);
  assert.equal(
    candidates.actorKeysHealth.includes(deriveSsoOwnerKey('auth0|legacy999', 'health')),
    true
  );
});

test('constantTimeEqualString matches identical secrets and rejects mismatches or empty strings', () => {
  assert.equal(constantTimeEqualString('super-secret-rpc-token-2026', 'super-secret-rpc-token-2026'), true);
  assert.equal(constantTimeEqualString('super-secret-rpc-token-2026', 'super-secret-rpc-token-2025'), false);
  assert.equal(constantTimeEqualString('short', 'much-longer-secret'), false);
  assert.equal(constantTimeEqualString('', ''), false);
});

test('assertReadOnlyUserSelectSql allows parameterized user-scoped SELECT and rejects all mutations', () => {
  assert.doesNotThrow(() =>
    assertReadOnlyUserSelectSql(
      'SELECT COUNT(*) AS cnt, MAX(created_at) AS last_at FROM workout_logs WHERE actor_key IN (?, ?)'
    )
  );

  assert.throws(() =>
    assertReadOnlyUserSelectSql('DELETE FROM workout_logs WHERE actor_key = ?')
  );
  assert.throws(() =>
    assertReadOnlyUserSelectSql('UPDATE workout_logs SET title = ? WHERE actor_key = ?')
  );
  assert.throws(() =>
    assertReadOnlyUserSelectSql('SELECT * FROM workout_logs WHERE actor_key = ?; DROP TABLE workout_logs')
  );
  assert.throws(() =>
    assertReadOnlyUserSelectSql('SELECT COUNT(*) FROM workout_logs')
  );
  assert.throws(() =>
    assertReadOnlyUserSelectSql('CREATE TABLE IF NOT EXISTS x (id TEXT) WHERE 1=1')
  );
});

test('verifyVzJwtWithJwks verifies real Web Crypto ES256 (P-256) JWT from accounts.vz.gay and rejects tampering', async () => {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JwkKeyEntry;
  publicJwk.kid = 'vzaccounts-es256-1';
  publicJwk.alg = 'ES256';
  publicJwk.use = 'sig';

  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = encodeBase64Url(
    new TextEncoder().encode(
      JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: 'vzaccounts-es256-1' })
    )
  );
  const payloadB64 = encodeBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        iss: 'https://accounts.vz.gay',
        sub: 'vzu_member_2026',
        legacy_auth0_sub: 'auth0|old_member_2025',
        email: 'member@example.com',
        vz_mail: 'member@vz.gay',
        name: 'Member VZ',
        iat: nowSec,
        exp: nowSec + 3600,
      })
    )
  );
  const signingInput = `${headerB64}.${payloadB64}`;
  const sigBuffer = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    keyPair.privateKey,
    new TextEncoder().encode(signingInput)
  );
  const validJwt = `${signingInput}.${encodeBase64Url(new Uint8Array(sigBuffer))}`;

  const verified = await verifyVzJwtWithJwks(validJwt, {
    issuer: 'https://accounts.vz.gay',
    jwksOverride: [publicJwk],
  });

  assert.ok(verified);
  assert.equal(verified.sub, 'vzu_member_2026');
  assert.equal(verified.legacyAuth0Sub, 'auth0|old_member_2025');
  assert.equal(verified.email, 'member@example.com');
  assert.equal(verified.vzMail, 'member@vz.gay');
  assert.equal(verified.verificationMethod, 'jwks_es256');
  assert.equal(
    verified.actorKeyCandidatesFit.includes(deriveSsoOwnerKey('auth0|old_member_2025', 'fit')),
    true
  );

  // Tampered payload must fail signature verification
  const tamperedPayload = encodeBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        iss: 'https://accounts.vz.gay',
        sub: 'vzu_admin_spoof',
        exp: nowSec + 3600,
      })
    )
  );
  const tamperedJwt = `${headerB64}.${tamperedPayload}.${encodeBase64Url(new Uint8Array(sigBuffer))}`;
  const rejected = await verifyVzJwtWithJwks(tamperedJwt, {
    issuer: 'https://accounts.vz.gay',
    jwksOverride: [publicJwk],
  });
  assert.equal(rejected, null);
});

test('verifyVzBearerToken seamlessly uses Cloudflare Service Binding VZACCOUNTS when bound', async () => {
  const calledUrls: string[] = [];
  const mockEnv: FitHealthD1Env = {
    VZACCOUNTS: {
      async fetch(input) {
        const url = typeof input === 'string' ? input : input.toString();
        calledUrls.push(url);
        return new Response(
          JSON.stringify({
            sub: 'vzu_binding_user',
            legacy_auth0_sub: 'auth0|binding_legacy',
            email: 'binding@example.com',
            vz_mail: 'binding@vz.gay',
            name: 'Binding User',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      },
    },
  };

  const session = await verifyVzBearerToken(
    'Bearer opaque_vz_access_token_service_binding_123456',
    { env: mockEnv }
  );

  assert.ok(session);
  assert.equal(session.sub, 'vzu_binding_user');
  assert.equal(session.legacyAuth0Sub, 'auth0|binding_legacy');
  assert.equal(session.verificationMethod, 'service_binding_userinfo');
  assert.equal(calledUrls.includes('https://vzaccounts.internal/oauth/userinfo'), true);
});

test('Dual-identity connector vault decrypts legacy Auth0 secrets when signed in with Akun VZ', async () => {
  const legacyActorKey = deriveSsoOwnerKey('auth0|legacy_runner_42', 'fit');
  const newActorKey = deriveSsoOwnerKey('vzu_new_runner_42', 'fit');

  await saveEncryptedConnectorVars({
    actorKey: legacyActorKey,
    providerId: 'strava',
    vars: { STRAVA_ACCESS_TOKEN: 'legacy_strava_bearer_99887766' },
  });

  const candidates = buildUserIdentityCandidates({
    vzSub: 'vzu_new_runner_42',
    legacyAuth0Sub: 'auth0|legacy_runner_42',
  });

  const summary = await listUserConnectorVaultSummary(
    newActorKey,
    null,
    candidates.actorKeysFit
  );
  const stravaSummary = summary.find((s) => s.providerId === 'strava');
  assert.ok(stravaSummary);
  assert.equal(stravaSummary.configuredVars.length, 1);

  const decrypted = await readDecryptedConnectorVarsForWorker({
    actorKey: newActorKey,
    actorKeyCandidates: candidates.actorKeysFit,
    providerId: 'strava',
    env: null,
  });
  assert.equal(decrypted.STRAVA_ACCESS_TOKEN, 'legacy_strava_bearer_99887766');
});

test('isAllowedOidcRedirectUri restricts callbacks to trusted fit/health origins and callback path', () => {
  assert.equal(isAllowedOidcRedirectUri('https://fit.vz.gay/auth/callback', 'fit.vz.gay'), true);
  assert.equal(isAllowedOidcRedirectUri('https://health.vz.gay/auth/callback', 'health.vz.gay'), true);
  assert.equal(isAllowedOidcRedirectUri('https://evil.example/auth/callback', 'fit.vz.gay'), false);
  assert.equal(isAllowedOidcRedirectUri('https://fit.vz.gay/evil-path', 'fit.vz.gay'), false);
});
