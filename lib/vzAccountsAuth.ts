import {
  getRuntimeCloudflareEnv,
  type FitHealthD1Env,
} from './d1Router';
import type { PortalService } from './types';

export const DEFAULT_VZ_ACCOUNTS_ISSUER = 'https://accounts.vz.gay';
export const DEFAULT_VZ_ACCOUNTS_DOMAIN = 'accounts.vz.gay';
export const DEFAULT_VZ_OIDC_CLIENT_ID = 'vzfithealth';
export const DEFAULT_MYACCOUNT_URL = 'https://myaccount.vz.gay';
export const VZ_CLIENT_HEADER_NAME = 'x-requested-with';
export const VZ_CLIENT_HEADER_VALUE = 'VZ-Web-Client';

export interface VzOidcRuntimeConfig {
  portal: PortalService;
  serviceDomain: string;
  appName: string;
  issuer: string;
  domain: string;
  clientId: string;
  myAccountUrl: string;
  redirectUri: string;
  logoutReturnTo: string;
  isPreviewHost: boolean;
}

export interface VzAuthUser {
  sub: string;
  legacyAuth0Sub?: string;
  name: string;
  preferredUsername?: string;
  nickname?: string;
  email?: string;
  vzMail?: string;
  email_verified?: boolean;
  picture?: string;
  avatarInitials: string;
  ownerKey: string;
  actorKeyCandidates?: string[];
}

export type TokenVerificationMethod =
  | 'jwks_es256'
  | 'jwks_rs256'
  | 'vz_userinfo'
  | 'service_binding_userinfo';

export interface DualIdentityInput {
  vzSub?: string | null;
  legacyAuth0Sub?: string | null;
  primaryEmail?: string | null;
  vzMail?: string | null;
}

export interface UserIdentityCandidates {
  subs: string[];
  emails: string[];
  allRawIds: string[];
  actorKeysFit: string[];
  actorKeysHealth: string[];
}

export interface VerifiedVzSession {
  sub: string;
  legacyAuth0Sub?: string;
  email?: string;
  vzMail?: string;
  name?: string;
  preferredUsername?: string;
  verificationMethod: TokenVerificationMethod;
  issuedAt?: number;
  expiresAt: number;
  actorKeyCandidatesFit: string[];
  actorKeyCandidatesHealth: string[];
}

export function getMyAccountProfileUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_MYACCOUNT_URL || '').trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // fall through to default
    }
  }
  return DEFAULT_MYACCOUNT_URL;
}

export function normalizeIssuerUrl(rawIssuer?: string | null): string {
  const trimmed = (rawIssuer || '').trim();
  if (!trimmed) return DEFAULT_VZ_ACCOUNTS_ISSUER;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:') return DEFAULT_VZ_ACCOUNTS_ISSUER;
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return DEFAULT_VZ_ACCOUNTS_ISSUER;
  }
}

export function extractDomainFromIssuer(issuer: string): string {
  try {
    return new URL(normalizeIssuerUrl(issuer)).hostname.toLowerCase();
  } catch {
    return DEFAULT_VZ_ACCOUNTS_DOMAIN;
  }
}

export function getSubdomainSessionOptInKey(portal: PortalService): string {
  return portal === 'health'
    ? 'vz_account_subdomain_optin_health'
    : 'vz_account_subdomain_optin_fit';
}

export function getPkceStateStorageKey(portal: PortalService): string {
  return portal === 'health' ? 'vz_oidc_pkce_health_v1' : 'vz_oidc_pkce_fit_v1';
}

export function getGuestOwnerKey(portal: PortalService): string {
  return portal === 'health' ? 'guest:health' : 'guest:fit';
}

export function deriveSsoOwnerKey(sub: string, portal: PortalService): string {
  const cleaned = sub.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 88);
  const safeSub = cleaned.length >= 4 ? cleaned : 'member';
  return `sso:${safeSub}:${portal}`;
}

/**
 * Dual-identity candidate builder for smooth migration from Auth0 to Akun VZ.
 * Matches records stored under any of:
 * - new Akun VZ `vzSub` (`vzu_...`)
 * - legacy Auth0 `legacyAuth0Sub` (`auth0|...`, `google-oauth2|...`)
 * - primary email (`primaryEmail`)
 * - `@vz.gay` mailbox (`vzMail`)
 * Expands both raw identifiers and `sso:<sanitized>:<portal>` owner keys.
 */
export function buildUserIdentityCandidates(
  identity: DualIdentityInput
): UserIdentityCandidates {
  const subs: string[] = [];
  const emails: string[] = [];

  const pushSub = (raw?: string | null) => {
    if (typeof raw !== 'string') return;
    const cleaned = raw.trim();
    if (cleaned.length >= 2 && cleaned.length <= 160 && !subs.includes(cleaned)) {
      subs.push(cleaned);
    }
  };

  const pushEmail = (raw?: string | null) => {
    if (typeof raw !== 'string') return;
    const cleaned = raw.trim().toLowerCase();
    if (
      cleaned.length >= 3 &&
      cleaned.length <= 200 &&
      cleaned.includes('@') &&
      !emails.includes(cleaned)
    ) {
      emails.push(cleaned);
    }
  };

  pushSub(identity.vzSub);
  pushSub(identity.legacyAuth0Sub);
  pushEmail(identity.primaryEmail);
  pushEmail(identity.vzMail);

  const allRawIds = Array.from(new Set([...subs, ...emails]));

  const buildForPortal = (portal: PortalService): string[] => {
    const keys = new Set<string>();
    for (const sub of subs) {
      keys.add(deriveSsoOwnerKey(sub, portal));
      keys.add(sub);
    }
    for (const email of emails) {
      keys.add(deriveSsoOwnerKey(email, portal));
      keys.add(email);
    }
    return Array.from(keys).slice(0, 16);
  };

  return {
    subs,
    emails,
    allRawIds,
    actorKeysFit: buildForPortal('fit'),
    actorKeysHealth: buildForPortal('health'),
  };
}

export function buildActorKeyCandidatesForService(
  identity: DualIdentityInput,
  service: PortalService
): string[] {
  const candidates = buildUserIdentityCandidates(identity);
  return service === 'health' ? candidates.actorKeysHealth : candidates.actorKeysFit;
}

export function deriveUserInitials(name: string): string {
  const tokens = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return 'VZ';
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[0][0]}${tokens[1][0]}`.toUpperCase();
}

export function isPreviewOrIframeHost(hostname: string, isFramed: boolean): boolean {
  const lower = hostname.trim().toLowerCase();
  const isLocalOrPreview =
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower.endsWith('.run.app') ||
    lower.endsWith('.webcontainer.io') ||
    lower.endsWith('.stackblitz.io');
  return isLocalOrPreview || isFramed;
}

/**
 * Strictly constrains OIDC post-login returnTo targets to same-origin relative
 * paths and strips OAuth callback query parameters (code, state, error).
 */
export function sanitizeSsoReturnTo(rawReturnTo: unknown, currentOrigin: string): string {
  if (typeof rawReturnTo !== 'string') return '/';
  const trimmed = rawReturnTo.trim();
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/';
  }

  try {
    const parsed = new URL(trimmed, currentOrigin);
    if (parsed.origin !== currentOrigin) return '/';
    parsed.searchParams.delete('code');
    parsed.searchParams.delete('state');
    parsed.searchParams.delete('error');
    parsed.searchParams.delete('error_description');
    const qs = parsed.searchParams.toString();
    return `${parsed.pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return '/';
  }
}

export function sanitizeHttpsAvatarUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function resolveVzOidcRuntimeConfig(
  portal: PortalService,
  origin: string,
  hostname: string,
  isFramed: boolean
): VzOidcRuntimeConfig {
  const issuer = normalizeIssuerUrl(
    process.env.NEXT_PUBLIC_VZ_ACCOUNTS_ISSUER || DEFAULT_VZ_ACCOUNTS_ISSUER
  );
  const domain = extractDomainFromIssuer(issuer);
  const clientId =
    (process.env.NEXT_PUBLIC_VZ_OIDC_CLIENT_ID || DEFAULT_VZ_OIDC_CLIENT_ID).trim() ||
    DEFAULT_VZ_OIDC_CLIENT_ID;
  const myAccountUrl = getMyAccountProfileUrl();

  const serviceDomain = portal === 'health' ? 'health.vz.gay' : 'fit.vz.gay';
  const appName = portal === 'health' ? 'VZ Health' : 'VZ Fit';
  const safeOrigin = (origin || `https://${serviceDomain}`).replace(/\/+$/, '');

  return {
    portal,
    serviceDomain,
    appName,
    issuer,
    domain,
    clientId,
    myAccountUrl,
    redirectUri: `${safeOrigin}/auth/callback`,
    logoutReturnTo: safeOrigin,
    isPreviewHost: isPreviewOrIframeHost(hostname, isFramed),
  };
}

/**
 * Decides whether the current subdomain should attempt to restore a session
 * on mount. Guarantees strict 2-subdomain isolation: signing into fit.vz.gay
 * never auto-signs into health.vz.gay without explicit user opt-in.
 */
export function shouldRestoreSubdomainSession(params: {
  hasOAuthCallbackParams: boolean;
  subdomainOptInFlag: string | null;
}): boolean {
  if (params.hasOAuthCallbackParams) return true;
  return params.subdomainOptInFlag === '1';
}

// ============================================================================
// Base64URL & PKCE (RFC 7636 S256) Utilities
// ============================================================================

export function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeBase64UrlToBytes(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlToJson<T>(input: string): T | null {
  try {
    const bytes = decodeBase64UrlToBytes(input);
    const text = new TextDecoder().decode(bytes);
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function generatePkceVerifier(byteLength = 48): string {
  const safeLen = Math.min(96, Math.max(32, byteLength));
  const bytes = crypto.getRandomValues(new Uint8Array(safeLen));
  return encodeBase64Url(bytes);
}

export function generateOidcRandomToken(byteLength = 24): string {
  const safeLen = Math.min(64, Math.max(16, byteLength));
  const bytes = crypto.getRandomValues(new Uint8Array(safeLen));
  return encodeBase64Url(bytes);
}

export async function derivePkceChallengeS256(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return encodeBase64Url(new Uint8Array(digest));
}

export function buildVzAuthorizeUrl(params: {
  issuer: string;
  clientId: string;
  redirectUri: string;
  state: string;
  nonce: string;
  codeChallenge: string;
  scope?: string;
  screenHint?: 'login' | 'signup';
}): string {
  const baseIssuer = normalizeIssuerUrl(params.issuer);
  const url = new URL('/oauth/authorize', baseIssuer);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', params.clientId);
  url.searchParams.set('redirect_uri', params.redirectUri);
  url.searchParams.set('scope', params.scope || 'openid profile email');
  url.searchParams.set('state', params.state);
  url.searchParams.set('nonce', params.nonce);
  url.searchParams.set('code_challenge', params.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  if (params.screenHint === 'signup') {
    url.searchParams.set('screen_hint', 'signup');
  }
  return url.toString();
}

export function buildVzLogoutUrl(params: {
  issuer: string;
  clientId: string;
  postLogoutRedirectUri: string;
  idTokenHint?: string | null;
}): string {
  const baseIssuer = normalizeIssuerUrl(params.issuer);
  const url = new URL('/oauth/logout', baseIssuer);
  url.searchParams.set('client_id', params.clientId);
  url.searchParams.set('post_logout_redirect_uri', params.postLogoutRedirectUri);
  if (params.idTokenHint && params.idTokenHint.trim()) {
    url.searchParams.set('id_token_hint', params.idTokenHint.trim());
  }
  return url.toString();
}

// ============================================================================
// Security Primitives: Constant-Time Comparison & Strictly Read-Only SQL Guard
// ============================================================================

/**
 * Constant-time string comparison resistant to timing side-channel leaks.
 * Used to verify `X-VZ-Internal-Secret` against `env.INTERNAL_RPC_SECRET`.
 */
export function constantTimeEqualString(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (!a || !b) return false;
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  const maxLen = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;
  for (let i = 0; i < maxLen; i++) {
    const byteA = i < bufA.length ? bufA[i] : 0;
    const byteB = i < bufB.length ? bufB[i] : 0;
    diff |= byteA ^ byteB;
  }
  return diff === 0;
}

const FORBIDDEN_SQL_MUTATION_REGEX =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|TRUNCATE)\b/i;

/**
 * Enforces that internal read-only summary queries execute strictly single-statement
 * parameterized SELECT statements bound to a WHERE clause.
 */
export function assertReadOnlyUserSelectSql(sql: string): void {
  const normalized = sql.trim();
  if (!normalized || !/^SELECT\s+/i.test(normalized)) {
    throw new Error('Read-only guard rejected non-SELECT SQL statement.');
  }
  if (normalized.includes(';') || normalized.includes('--') || normalized.includes('/*')) {
    throw new Error('Read-only guard rejected multi-statement or commented SQL.');
  }
  if (FORBIDDEN_SQL_MUTATION_REGEX.test(normalized)) {
    throw new Error('Read-only guard rejected mutating SQL keyword.');
  }
  if (!/\bWHERE\b/i.test(normalized)) {
    throw new Error('Read-only guard requires a user-scoped WHERE clause.');
  }
}

export function extractBearerToken(authorizationHeader: string | null): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length >= 16 && token.length <= 8192 ? token : null;
}

/**
 * Computes a fast deterministic FNV-1a integrity checksum for client-side
 * account storage envelopes to detect tampering or corruption.
 */
export function computeAccountStorageChecksum(ownerKey: string, serializedData: string): string {
  const input = `${ownerKey}::${serializedData}::vz_integrity_v2`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export async function hashTokenSha256(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const digestBuffer = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digestBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// ============================================================================
// JWT Parsing & JWKS Verification (ES256 P-256 + RS256 + Service Binding)
// ============================================================================

export interface ParsedJwtParts {
  header: {
    alg?: string;
    typ?: string;
    kid?: string;
  };
  payload: {
    iss?: string;
    sub?: string;
    legacy_auth0_sub?: string;
    legacy_sub?: string;
    auth0_sub?: string;
    aud?: string | string[];
    exp?: number;
    nbf?: number;
    iat?: number;
    email?: string;
    vz_mail?: string;
    name?: string;
    preferred_username?: string;
    picture?: string;
    email_verified?: boolean;
  };
  signingInput: string;
  signatureBytes: Uint8Array;
}

export function parseJwtParts(token: string): ParsedJwtParts | null {
  const segments = token.split('.');
  if (segments.length !== 3) return null;
  const [rawHeader, rawPayload, rawSig] = segments;
  if (!rawHeader || !rawPayload || !rawSig) return null;

  const header = decodeBase64UrlToJson<ParsedJwtParts['header']>(rawHeader);
  const payload = decodeBase64UrlToJson<ParsedJwtParts['payload']>(rawPayload);
  if (!header || !payload) return null;

  try {
    const signatureBytes = decodeBase64UrlToBytes(rawSig);
    return {
      header,
      payload,
      signingInput: `${rawHeader}.${rawPayload}`,
      signatureBytes,
    };
  } catch {
    return null;
  }
}

export interface JwkKeyEntry extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

interface CachedJwks {
  keys: JwkKeyEntry[];
  expiresAt: number;
}

const jwksCacheByOrigin = new Map<string, CachedJwks>();
const serverSessionCache = new Map<string, VerifiedVzSession>();

/**
 * Fetches an endpoint on Akun VZ, preferring Cloudflare Service Binding `env.VZACCOUNTS`
 * (`https://vzaccounts.internal/...`) when bound and falling back to HTTPS issuer origin.
 */
export async function fetchVzAccountsEndpoint(
  path: string,
  init?: RequestInit,
  options?: { issuer?: string; env?: FitHealthD1Env | null }
): Promise<{ response: Response; viaServiceBinding: boolean }> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const effectiveEnv = options?.env ?? getRuntimeCloudflareEnv();

  if (effectiveEnv?.VZACCOUNTS) {
    const response = await effectiveEnv.VZACCOUNTS.fetch(
      `https://vzaccounts.internal${normalizedPath}`,
      init
    );
    return { response, viaServiceBinding: true };
  }

  const issuer = normalizeIssuerUrl(
    options?.issuer ||
      effectiveEnv?.VZ_ACCOUNTS_ISSUER ||
      process.env.NEXT_PUBLIC_VZ_ACCOUNTS_ISSUER ||
      DEFAULT_VZ_ACCOUNTS_ISSUER
  );

  const response = await fetch(`${issuer}${normalizedPath}`, init);
  return { response, viaServiceBinding: false };
}

async function fetchJwksKeys(options?: {
  issuer?: string;
  env?: FitHealthD1Env | null;
}): Promise<JwkKeyEntry[]> {
  const effectiveEnv = options?.env ?? getRuntimeCloudflareEnv();
  const issuer = normalizeIssuerUrl(
    options?.issuer ||
      effectiveEnv?.VZ_ACCOUNTS_ISSUER ||
      process.env.NEXT_PUBLIC_VZ_ACCOUNTS_ISSUER ||
      DEFAULT_VZ_ACCOUNTS_ISSUER
  );
  const cacheKey = effectiveEnv?.VZACCOUNTS ? `binding::${issuer}` : issuer;

  const now = Date.now();
  const cached = jwksCacheByOrigin.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.keys;
  }

  const { response } = await fetchVzAccountsEndpoint(
    '/.well-known/jwks.json',
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    },
    { issuer, env: effectiveEnv }
  );

  if (!response.ok) return [];

  const data = (await response.json()) as { keys?: unknown };
  if (!Array.isArray(data.keys)) return [];
  const keys = data.keys.filter((k): k is JwkKeyEntry => Boolean(k && typeof k === 'object'));

  jwksCacheByOrigin.set(cacheKey, {
    keys,
    expiresAt: now + 30 * 60 * 1000,
  });
  return keys;
}

function buildVerifiedSessionFromClaims(params: {
  sub: string;
  legacyAuth0Sub?: string;
  email?: string;
  vzMail?: string;
  name?: string;
  preferredUsername?: string;
  verificationMethod: TokenVerificationMethod;
  issuedAt?: number;
  expiresAt: number;
}): VerifiedVzSession {
  const identityCandidates = buildUserIdentityCandidates({
    vzSub: params.sub,
    legacyAuth0Sub: params.legacyAuth0Sub,
    primaryEmail: params.email,
    vzMail: params.vzMail,
  });

  return {
    sub: params.sub,
    legacyAuth0Sub: params.legacyAuth0Sub,
    email: params.email,
    vzMail: params.vzMail,
    name: params.name,
    preferredUsername: params.preferredUsername,
    verificationMethod: params.verificationMethod,
    issuedAt: params.issuedAt,
    expiresAt: params.expiresAt,
    actorKeyCandidatesFit: identityCandidates.actorKeysFit,
    actorKeyCandidatesHealth: identityCandidates.actorKeysHealth,
  };
}

/**
 * Verifies a 3-segment ES256 (ECDSA P-256) or RS256 JWT issued by Akun VZ
 * against `/.well-known/jwks.json` (via `VZACCOUNTS` Service Binding or HTTPS)
 * using standard Web Crypto API.
 */
export async function verifyVzJwtWithJwks(
  token: string,
  options?: {
    issuer?: string;
    expectedAudience?: string;
    env?: FitHealthD1Env | null;
    jwksOverride?: JwkKeyEntry[];
  }
): Promise<VerifiedVzSession | null> {
  const parsed = parseJwtParts(token);
  if (!parsed) return null;

  const alg = parsed.header.alg;
  if (alg !== 'ES256' && alg !== 'RS256') {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const { payload } = parsed;

  if (typeof payload.sub !== 'string' || !payload.sub.trim()) return null;
  if (typeof payload.exp === 'number' && payload.exp <= nowSec - 15) return null;
  if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 15) return null;

  const effectiveEnv = options?.env ?? getRuntimeCloudflareEnv();
  const issuer = normalizeIssuerUrl(
    options?.issuer ||
      effectiveEnv?.VZ_ACCOUNTS_ISSUER ||
      process.env.NEXT_PUBLIC_VZ_ACCOUNTS_ISSUER ||
      DEFAULT_VZ_ACCOUNTS_ISSUER
  );
  const issuerWithSlash = `${issuer}/`;

  if (payload.iss !== issuer && payload.iss !== issuerWithSlash) {
    return null;
  }

  if (options?.expectedAudience && options.expectedAudience.trim()) {
    const audList = Array.isArray(payload.aud)
      ? payload.aud
      : typeof payload.aud === 'string'
        ? [payload.aud]
        : [];
    if (!audList.includes(options.expectedAudience.trim())) {
      return null;
    }
  }

  try {
    const keys = options?.jwksOverride ?? (await fetchJwksKeys({ issuer, env: effectiveEnv }));
    const kid = parsed.header.kid;
    const expectedKty = alg === 'ES256' ? 'EC' : 'RSA';

    const matchingJwk = keys.find((k) => {
      if (k.kty !== expectedKty) return false;
      if (k.use && k.use !== 'sig') return false;
      if (alg === 'ES256' && k.crv && k.crv !== 'P-256') return false;
      if (kid && k.kid && k.kid !== kid) return false;
      return true;
    });

    if (!matchingJwk) return null;

    const dataBytes = new TextEncoder().encode(parsed.signingInput);
    let isValid = false;

    if (alg === 'ES256') {
      const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        matchingJwk,
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['verify']
      );
      isValid = await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        cryptoKey,
        parsed.signatureBytes as unknown as BufferSource,
        dataBytes
      );
    } else {
      const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        matchingJwk,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      isValid = await crypto.subtle.verify(
        'RSASSA-PKCS1-v1_5',
        cryptoKey,
        parsed.signatureBytes as unknown as BufferSource,
        dataBytes
      );
    }

    if (!isValid) return null;

    const expMs =
      typeof payload.exp === 'number'
        ? Math.min(payload.exp * 1000, Date.now() + 5 * 60 * 1000)
        : Date.now() + 5 * 60 * 1000;

    const legacySubRaw =
      payload.legacy_auth0_sub || payload.legacy_sub || payload.auth0_sub;

    return buildVerifiedSessionFromClaims({
      sub: payload.sub.trim(),
      legacyAuth0Sub: typeof legacySubRaw === 'string' && legacySubRaw.trim() ? legacySubRaw.trim() : undefined,
      email: typeof payload.email === 'string' && payload.email.trim() ? payload.email.trim().toLowerCase() : undefined,
      vzMail: typeof payload.vz_mail === 'string' && payload.vz_mail.trim() ? payload.vz_mail.trim().toLowerCase() : undefined,
      name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : undefined,
      preferredUsername:
        typeof payload.preferred_username === 'string' && payload.preferred_username.trim()
          ? payload.preferred_username.trim()
          : undefined,
      verificationMethod: alg === 'ES256' ? 'jwks_es256' : 'jwks_rs256',
      issuedAt: typeof payload.iat === 'number' ? payload.iat * 1000 : undefined,
      expiresAt: expMs,
    });
  } catch {
    return null;
  }
}

export async function purgeServerTokenCache(authorizationHeader: string | null): Promise<boolean> {
  const token = extractBearerToken(authorizationHeader);
  if (!token) return false;
  const tokenHash = await hashTokenSha256(token);
  return serverSessionCache.delete(tokenHash);
}

/**
 * Verifies an Akun VZ Bearer token on the server:
 * 1. Checks SHA-256 hashed in-memory cache (5-minute max TTL).
 * 2. If 3-segment JWT, cryptographically verifies ES256/RS256 against JWKS
 *    (`env.VZACCOUNTS` Service Binding or `https://accounts.vz.gay/.well-known/jwks.json`).
 * 3. Falls back to `/oauth/userinfo` (via `env.VZACCOUNTS` Service Binding or HTTPS)
 *    for opaque tokens or enriched profile/dual-identity claims.
 */
export async function verifyVzBearerToken(
  authorizationHeader: string | null,
  options?: {
    issuer?: string;
    env?: FitHealthD1Env | null;
    jwksOverride?: JwkKeyEntry[];
  }
): Promise<VerifiedVzSession | null> {
  const token = extractBearerToken(authorizationHeader);
  if (!token) return null;

  const now = Date.now();
  const tokenHash = await hashTokenSha256(token);
  const cached = serverSessionCache.get(tokenHash);
  if (cached && cached.expiresAt > now) {
    return cached;
  }

  const effectiveEnv = options?.env ?? getRuntimeCloudflareEnv();
  const issuer = normalizeIssuerUrl(
    options?.issuer ||
      effectiveEnv?.VZ_ACCOUNTS_ISSUER ||
      process.env.NEXT_PUBLIC_VZ_ACCOUNTS_ISSUER ||
      DEFAULT_VZ_ACCOUNTS_ISSUER
  );

  if (token.split('.').length === 3) {
    const jwksVerified = await verifyVzJwtWithJwks(token, {
      issuer,
      env: effectiveEnv,
      jwksOverride: options?.jwksOverride,
    });
    if (jwksVerified) {
      serverSessionCache.set(tokenHash, jwksVerified);
      return jwksVerified;
    }
  }

  try {
    const { response, viaServiceBinding } = await fetchVzAccountsEndpoint(
      '/oauth/userinfo',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
      { issuer, env: effectiveEnv }
    );
    if (!response.ok) return null;

    const payload = (await response.json()) as {
      sub?: unknown;
      legacy_auth0_sub?: unknown;
      legacy_sub?: unknown;
      auth0_sub?: unknown;
      email?: unknown;
      vz_mail?: unknown;
      name?: unknown;
      preferred_username?: unknown;
    };
    if (typeof payload.sub !== 'string' || !payload.sub.trim()) return null;

    const legacySubRaw =
      payload.legacy_auth0_sub || payload.legacy_sub || payload.auth0_sub;

    const verified = buildVerifiedSessionFromClaims({
      sub: payload.sub.trim(),
      legacyAuth0Sub:
        typeof legacySubRaw === 'string' && legacySubRaw.trim()
          ? legacySubRaw.trim()
          : undefined,
      email:
        typeof payload.email === 'string' && payload.email.trim()
          ? payload.email.trim().toLowerCase()
          : undefined,
      vzMail:
        typeof payload.vz_mail === 'string' && payload.vz_mail.trim()
          ? payload.vz_mail.trim().toLowerCase()
          : undefined,
      name:
        typeof payload.name === 'string' && payload.name.trim()
          ? payload.name.trim()
          : undefined,
      preferredUsername:
        typeof payload.preferred_username === 'string' && payload.preferred_username.trim()
          ? payload.preferred_username.trim()
          : undefined,
      verificationMethod: viaServiceBinding ? 'service_binding_userinfo' : 'vz_userinfo',
      issuedAt: now,
      expiresAt: now + 5 * 60 * 1000,
    });

    serverSessionCache.set(tokenHash, verified);
    return verified;
  } catch {
    return null;
  }
}

// ============================================================================
// Rate Limiting & CSRF / Origin / Redirect URI Guards
// ============================================================================

interface RateWindow {
  count: number;
  resetAt: number;
}

const ipRateWindows = new Map<string, RateWindow>();

export function checkApiRateLimit(
  clientKey: string,
  limit = 40,
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const safeKey = (clientKey || 'anon').slice(0, 96);
  const existing = ipRateWindows.get(safeKey);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    ipRateWindows.set(safeKey, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function isAllowedOidcRedirectUri(
  rawUri: string,
  requestHostHeader: string | null
): boolean {
  try {
    const parsed = new URL(rawUri);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    const requestHost = (requestHostHeader ?? '')
      .split(',')[0]
      .trim()
      .replace(/:\d+$/, '')
      .toLowerCase();

    if (
      host === 'fit.vz.gay' ||
      host === 'health.vz.gay' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.run.app') ||
      (requestHost && host === requestHost)
    ) {
      return parsed.pathname === '/auth/callback' || parsed.pathname === '/';
    }
    return false;
  } catch {
    return false;
  }
}

export function validateApiRequestSecurity(params: {
  method: string;
  originHeader: string | null;
  hostHeader: string | null;
  requestedWithHeader: string | null;
  requireCustomHeader?: boolean;
}): { ok: boolean; reason?: string } {
  if (params.requireCustomHeader) {
    const rw = (params.requestedWithHeader ?? '').trim();
    if (rw !== VZ_CLIENT_HEADER_VALUE) {
      return { ok: false, reason: 'Missing or invalid X-Requested-With client header' };
    }
  }

  const origin = (params.originHeader ?? '').trim();
  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      const originHost = parsedOrigin.hostname.toLowerCase();
      const requestHost = (params.hostHeader ?? '')
        .split(',')[0]
        .trim()
        .replace(/:\d+$/, '')
        .toLowerCase();

      const isAllowedVzOrigin =
        originHost === 'fit.vz.gay' ||
        originHost === 'health.vz.gay' ||
        originHost === 'vz.gay' ||
        originHost === 'myaccount.vz.gay' ||
        originHost === 'localhost' ||
        originHost === '127.0.0.1' ||
        originHost.endsWith('.run.app') ||
        (requestHost && originHost === requestHost);

      if (!isAllowedVzOrigin) {
        return { ok: false, reason: 'Untrusted request Origin' };
      }
    } catch {
      return { ok: false, reason: 'Malformed Origin header' };
    }
  } else if (params.method.toUpperCase() !== 'GET' && params.method.toUpperCase() !== 'HEAD') {
    if ((params.requestedWithHeader ?? '').trim() !== VZ_CLIENT_HEADER_VALUE) {
      return { ok: false, reason: 'Missing Origin and X-Requested-With on mutation request' };
    }
  }

  return { ok: true };
}
