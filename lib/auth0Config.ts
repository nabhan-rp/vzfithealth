import type { PortalService } from './types';

export const DEFAULT_AUTH0_DOMAIN = 'accounts.vz.gay';
export const DEFAULT_AUTH0_CLIENT_ID = 'PqjsixbM2v5m1x9BWakveyXx8GuXj0Im';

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

// Server-side Auth0 Bearer token verification cache (5-minute TTL, matching vzrtc)
interface CachedUserInfo {
  sub: string;
  email?: string;
  name?: string;
  expiresAt: number;
}

const serverUserInfoCache = new Map<string, CachedUserInfo>();

export function extractBearerToken(authorizationHeader: string | null): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length >= 16 && token.length <= 4096 ? token : null;
}

export async function verifyAuth0BearerToken(
  authorizationHeader: string | null,
  auth0Domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN || DEFAULT_AUTH0_DOMAIN
): Promise<{ sub: string; email?: string; name?: string } | null> {
  const token = extractBearerToken(authorizationHeader);
  if (!token) return null;

  const now = Date.now();
  const cached = serverUserInfoCache.get(token);
  if (cached && cached.expiresAt > now) {
    return { sub: cached.sub, email: cached.email, name: cached.name };
  }

  const safeDomain = auth0Domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!/^[a-z0-9.-]+$/i.test(safeDomain)) return null;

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

    const verified = {
      sub: payload.sub.trim(),
      email: typeof payload.email === 'string' ? payload.email.trim() : undefined,
      name: typeof payload.name === 'string' ? payload.name.trim() : undefined,
    };

    serverUserInfoCache.set(token, {
      ...verified,
      expiresAt: now + 5 * 60 * 1000,
    });
    return verified;
  } catch {
    return null;
  }
}
