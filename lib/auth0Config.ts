import type { PortalService } from './types';

export const DEFAULT_AUTH0_DOMAIN = 'accounts.vz.gay';
export const DEFAULT_AUTH0_CLIENT_ID = 'PqjsixbM2v5m1x9BWakveyXx8GuXj0Im';
export const VZ_CLIENT_HEADER_NAME = 'x-requested-with';
export const VZ_CLIENT_HEADER_VALUE = 'VZ-Web-Client';

export interface Auth0RuntimeConfig {
  portal: PortalService;
  serviceDomain: string;
  appName: string;
  domain: string;
  clientId: string;
  audience: string;
  redirectUri: string;
  logoutReturnTo: string;
  isPreviewHost: boolean;
}

export interface VzAuthUser {
  sub: string;
  name: string;
  nickname?: string;
  email?: string;
  email_verified?: boolean;
  picture?: string;
  avatarInitials: string;
  ownerKey: string;
}

export type TokenVerificationMethod = 'jwks_rs256' | 'auth0_userinfo';

export interface VerifiedAuth0Session {
  sub: string;
  email?: string;
  name?: string;
  verificationMethod: TokenVerificationMethod;
  issuedAt?: number;
  expiresAt: number;
}

export function getSubdomainSessionOptInKey(portal: PortalService): string {
  return portal === 'health'
    ? 'vz_auth_subdomain_optin_health'
    : 'vz_auth_subdomain_optin_fit';
}

export function getGuestOwnerKey(portal: PortalService): string {
  return portal === 'health' ? 'guest:health' : 'guest:fit';
}

export function deriveSsoOwnerKey(sub: string, portal: PortalService): string {
  const cleaned = sub.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 88);
  const safeSub = cleaned.length >= 4 ? cleaned : 'member';
  return `sso:${safeSub}:${portal}`;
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
 * Strictly constrains Auth0 post-login returnTo targets to same-origin relative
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

export function resolveAuth0RuntimeConfig(
  portal: PortalService,
  origin: string,
  hostname: string,
  isFramed: boolean
): Auth0RuntimeConfig {
  const domain =
    (process.env.NEXT_PUBLIC_AUTH0_DOMAIN || DEFAULT_AUTH0_DOMAIN).trim() ||
    DEFAULT_AUTH0_DOMAIN;
  const clientId =
    (process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || DEFAULT_AUTH0_CLIENT_ID).trim() ||
    DEFAULT_AUTH0_CLIENT_ID;
  const audience = (process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || '').trim();

  const serviceDomain = portal === 'health' ? 'health.vz.gay' : 'fit.vz.gay';
  const appName = portal === 'health' ? 'VZ Health' : 'VZ Fit';
  const safeOrigin = origin || `https://${serviceDomain}`;

  return {
    portal,
    serviceDomain,
    appName,
    domain,
    clientId,
    audience,
    redirectUri: safeOrigin,
    logoutReturnTo: safeOrigin,
    isPreviewHost: isPreviewOrIframeHost(hostname, isFramed),
  };
}

/**
 * Decides whether the current subdomain should attempt to restore a cached Auth0
 * session on mount. Guarantees strict 2-subdomain isolation: logging into
 * fit.vz.gay NEVER auto-logs into health.vz.gay unless the user explicitly
 * opted in on that subdomain or is returning from an active OAuth redirect.
 */
export function shouldRestoreSubdomainSession(params: {
  hasOAuthCallbackParams: boolean;
  subdomainOptInFlag: string | null;
}): boolean {
  if (params.hasOAuthCallbackParams) return true;
  return params.subdomainOptInFlag === '1';
}

export function extractBearerToken(authorizationHeader: string | null): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length >= 16 && token.length <= 4096 ? token : null;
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

/**
 * Computes a SHA-256 hex digest using standard Web Crypto API so raw bearer
 * tokens are never stored as plaintext keys in server memory caches.
 */
export async function hashTokenSha256(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const digestBuffer = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digestBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function decodeBase64UrlToBytes(input: string): Uint8Array {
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

export interface ParsedJwtParts {
  header: {
    alg?: string;
    typ?: string;
    kid?: string;
  };
  payload: {
    iss?: string;
    sub?: string;
    aud?: string | string[];
    exp?: number;
    nbf?: number;
    iat?: number;
    email?: string;
    name?: string;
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

interface JwkKeyEntry extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

interface CachedJwks {
  keys: JwkKeyEntry[];
  expiresAt: number;
}

const jwksCacheByDomain = new Map<string, CachedJwks>();
const serverUserInfoCache = new Map<string, VerifiedAuth0Session>();

async function fetchJwksForDomain(safeDomain: string): Promise<JwkKeyEntry[]> {
  const now = Date.now();
  const cached = jwksCacheByDomain.get(safeDomain);
  if (cached && cached.expiresAt > now) {
    return cached.keys;
  }

  const res = await fetch(`https://${safeDomain}/.well-known/jwks.json`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) return [];

  const data = (await res.json()) as { keys?: unknown };
  if (!Array.isArray(data.keys)) return [];
  const keys = data.keys.filter((k): k is JwkKeyEntry => Boolean(k && typeof k === 'object'));

  jwksCacheByDomain.set(safeDomain, {
    keys,
    expiresAt: now + 30 * 60 * 1000,
  });
  return keys;
}

/**
 * Verifies a 3-segment RS256 JWT against Auth0's JWKS endpoint using Web Crypto API.
 */
export async function verifyJwtWithJwks(
  token: string,
  safeDomain: string,
  expectedAudience?: string
): Promise<VerifiedAuth0Session | null> {
  const parsed = parseJwtParts(token);
  if (!parsed) return null;

  if (parsed.header.alg !== 'RS256' || !parsed.header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const { payload } = parsed;

  if (typeof payload.sub !== 'string' || !payload.sub.trim()) return null;
  if (typeof payload.exp === 'number' && payload.exp <= nowSec - 15) return null;
  if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 15) return null;

  const expectedIssuer = `https://${safeDomain}/`;
  if (payload.iss !== expectedIssuer && payload.iss !== `https://${safeDomain}`) {
    return null;
  }

  if (expectedAudience && expectedAudience.trim()) {
    const audList = Array.isArray(payload.aud)
      ? payload.aud
      : typeof payload.aud === 'string'
        ? [payload.aud]
        : [];
    if (!audList.includes(expectedAudience.trim())) {
      return null;
    }
  }

  try {
    const keys = await fetchJwksForDomain(safeDomain);
    const matchingJwk = keys.find(
      (k) => k.kid === parsed.header.kid && k.kty === 'RSA' && (!k.use || k.use === 'sig')
    );
    if (!matchingJwk) return null;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      matchingJwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const dataBytes = new TextEncoder().encode(parsed.signingInput);
    const isValid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      parsed.signatureBytes as unknown as BufferSource,
      dataBytes
    );
    if (!isValid) return null;

    const expMs =
      typeof payload.exp === 'number'
        ? Math.min(payload.exp * 1000, Date.now() + 5 * 60 * 1000)
        : Date.now() + 5 * 60 * 1000;

    return {
      sub: payload.sub.trim(),
      email: typeof payload.email === 'string' ? payload.email.trim() : undefined,
      name: typeof payload.name === 'string' ? payload.name.trim() : undefined,
      verificationMethod: 'jwks_rs256',
      issuedAt: typeof payload.iat === 'number' ? payload.iat * 1000 : undefined,
      expiresAt: expMs,
    };
  } catch {
    return null;
  }
}

export async function purgeServerTokenCache(authorizationHeader: string | null): Promise<boolean> {
  const token = extractBearerToken(authorizationHeader);
  if (!token) return false;
  const tokenHash = await hashTokenSha256(token);
  return serverUserInfoCache.delete(tokenHash);
}

/**
 * Verifies an Auth0 Bearer token on the server:
 * 1. Checks SHA-256 hashed in-memory cache (5-minute max TTL).
 * 2. If the token is a 3-segment RS256 JWT, verifies cryptographic signature against JWKS.
 * 3. If the token is an opaque access token (or needs user profile claims), verifies via /userinfo.
 */
export async function verifyAuth0BearerToken(
  authorizationHeader: string | null,
  auth0Domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN || DEFAULT_AUTH0_DOMAIN
): Promise<VerifiedAuth0Session | null> {
  const token = extractBearerToken(authorizationHeader);
  if (!token) return null;

  const now = Date.now();
  const tokenHash = await hashTokenSha256(token);
  const cached = serverUserInfoCache.get(tokenHash);
  if (cached && cached.expiresAt > now) {
    return cached;
  }

  const safeDomain = auth0Domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!/^[a-z0-9.-]+$/i.test(safeDomain)) return null;

  // Attempt cryptographic RS256 JWKS verification first when token is a JWT
  if (token.split('.').length === 3) {
    const jwksVerified = await verifyJwtWithJwks(
      token,
      safeDomain,
      process.env.NEXT_PUBLIC_AUTH0_AUDIENCE
    );
    if (jwksVerified) {
      serverUserInfoCache.set(tokenHash, jwksVerified);
      return jwksVerified;
    }
  }

  // Fallback to Auth0 /userinfo endpoint for opaque tokens
  try {
    const res = await fetch(`https://${safeDomain}/userinfo`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });
    if (!res.ok) return null;

    const payload = (await res.json()) as {
      sub?: unknown;
      email?: unknown;
      name?: unknown;
    };
    if (typeof payload.sub !== 'string' || !payload.sub.trim()) return null;

    const verified: VerifiedAuth0Session = {
      sub: payload.sub.trim(),
      email: typeof payload.email === 'string' ? payload.email.trim() : undefined,
      name: typeof payload.name === 'string' ? payload.name.trim() : undefined,
      verificationMethod: 'auth0_userinfo',
      issuedAt: now,
      expiresAt: now + 5 * 60 * 1000,
    };

    serverUserInfoCache.set(tokenHash, verified);
    return verified;
  } catch {
    return null;
  }
}

// Sliding-window per-IP rate limiter for authentication & mutation API endpoints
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

/**
 * Validates Origin / Referer and custom X-Requested-With header on authenticated
 * or state-changing API requests to prevent cross-site request forgery (CSRF).
 */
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
    // Non-GET requests must either provide a valid Origin or the explicit VZ-Web-Client header
    if ((params.requestedWithHeader ?? '').trim() !== VZ_CLIENT_HEADER_VALUE) {
      return { ok: false, reason: 'Missing Origin and X-Requested-With on mutation request' };
    }
  }

  return { ok: true };
}
