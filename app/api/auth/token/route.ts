import { NextRequest, NextResponse } from 'next/server';
import {
  buildUserIdentityCandidates,
  checkApiRateLimit,
  DEFAULT_VZ_OIDC_CLIENT_ID,
  deriveSsoOwnerKey,
  deriveUserInitials,
  fetchVzAccountsEndpoint,
  isAllowedOidcRedirectUri,
  parseJwtParts,
  sanitizeHttpsAvatarUrl,
  validateApiRequestSecurity,
  VZ_CLIENT_HEADER_NAME,
} from '@/lib/vzAccountsAuth';
import { resolvePortalFromRequest } from '@/lib/hostRouter';

export const dynamic = 'force-dynamic';

function extractClientIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  );
}

/**
 * POST /api/auth/token
 * Server-side OIDC Authorization Code + PKCE (S256) exchange against Akun VZ
 * (`env.VZACCOUNTS` Service Binding when bound, or `https://accounts.vz.gay/oauth/token`),
 * followed by `/oauth/userinfo` enrichment so dual-identity claims are returned cleanly.
 */
export async function POST(req: NextRequest) {
  const clientIp = extractClientIp(req);
  const rate = checkApiRateLimit(`oidc_token:${clientIp}`, 25, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many sign-in attempts. Please try again shortly.' },
      {
        status: 429,
        headers: {
          'Cache-Control': 'no-store',
          'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)),
        },
      }
    );
  }

  const hostHeader = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const security = validateApiRequestSecurity({
    method: 'POST',
    originHeader: req.headers.get('origin'),
    hostHeader,
    requestedWithHeader: req.headers.get(VZ_CLIENT_HEADER_NAME),
    requireCustomHeader: true,
  });

  if (!security.ok) {
    return NextResponse.json(
      { ok: false, error: security.reason || 'Forbidden request origin' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let body: {
    code?: unknown;
    codeVerifier?: unknown;
    redirectUri?: unknown;
    clientId?: unknown;
    portal?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON body' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const codeVerifier = typeof body.codeVerifier === 'string' ? body.codeVerifier.trim() : '';
  const redirectUri = typeof body.redirectUri === 'string' ? body.redirectUri.trim() : '';
  const clientId =
    (typeof body.clientId === 'string' && body.clientId.trim()) ||
    process.env.NEXT_PUBLIC_VZ_OIDC_CLIENT_ID ||
    DEFAULT_VZ_OIDC_CLIENT_ID;

  if (!code || code.length > 2048 || !codeVerifier || codeVerifier.length < 43 || codeVerifier.length > 128) {
    return NextResponse.json(
      { ok: false, error: 'Invalid authorization code or PKCE code_verifier' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!isAllowedOidcRedirectUri(redirectUri, hostHeader)) {
    return NextResponse.json(
      { ok: false, error: 'Redirect URI is not allowed' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const formParams = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
    });

    const { response: tokenRes } = await fetchVzAccountsEndpoint('/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: formParams.toString(),
      cache: 'no-store',
    });

    if (!tokenRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Sesi masuk Akun VZ tidak dapat diverifikasi. Silakan coba masuk kembali.',
        },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      id_token?: string;
      expires_in?: number;
      token_type?: string;
      scope?: string;
    };

    const accessToken = tokenJson.access_token || '';
    const idToken = tokenJson.id_token || '';
    if (!accessToken) {
      return NextResponse.json(
        { ok: false, error: 'Token akses tidak tersedia dari Akun VZ.' },
        { status: 502, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // Fetch enriched userinfo claims from Akun VZ (prefers VZACCOUNTS Service Binding)
    let userInfo: Record<string, unknown> | null = null;
    try {
      const { response: infoRes } = await fetchVzAccountsEndpoint('/oauth/userinfo', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      });
      if (infoRes.ok) {
        userInfo = (await infoRes.json()) as Record<string, unknown>;
      }
    } catch {
      userInfo = null;
    }

    const idClaims = idToken ? parseJwtParts(idToken)?.payload : undefined;
    const accessClaims = parseJwtParts(accessToken)?.payload;

    const sub =
      (typeof userInfo?.sub === 'string' && userInfo.sub.trim()) ||
      (typeof idClaims?.sub === 'string' && idClaims.sub.trim()) ||
      (typeof accessClaims?.sub === 'string' && accessClaims.sub.trim()) ||
      '';

    if (!sub) {
      return NextResponse.json(
        { ok: false, error: 'Identitas akun tidak ditemukan pada token.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const legacyRaw =
      userInfo?.legacy_auth0_sub ||
      userInfo?.legacy_sub ||
      userInfo?.auth0_sub ||
      idClaims?.legacy_auth0_sub ||
      idClaims?.legacy_sub ||
      accessClaims?.legacy_auth0_sub;
    const legacyAuth0Sub =
      typeof legacyRaw === 'string' && legacyRaw.trim() ? legacyRaw.trim() : undefined;

    const emailRaw = userInfo?.email ?? idClaims?.email ?? accessClaims?.email;
    const email =
      typeof emailRaw === 'string' && emailRaw.trim() ? emailRaw.trim().toLowerCase() : undefined;

    const vzMailRaw = userInfo?.vz_mail ?? idClaims?.vz_mail ?? accessClaims?.vz_mail;
    const vzMail =
      typeof vzMailRaw === 'string' && vzMailRaw.trim()
        ? vzMailRaw.trim().toLowerCase()
        : undefined;

    const preferredUsernameRaw =
      userInfo?.preferred_username ?? idClaims?.preferred_username ?? accessClaims?.preferred_username;
    const preferredUsername =
      typeof preferredUsernameRaw === 'string' && preferredUsernameRaw.trim()
        ? preferredUsernameRaw.trim()
        : undefined;

    const nameRaw = userInfo?.name ?? idClaims?.name ?? accessClaims?.name;
    const displayName =
      (typeof nameRaw === 'string' && nameRaw.trim()) ||
      preferredUsername ||
      vzMail ||
      email ||
      'Pengguna Akun VZ';

    const portalTarget = resolvePortalFromRequest({
      hostHeader: req.headers.get('x-vz-portal-host') || hostHeader,
      portalQuery: typeof body.portal === 'string' ? body.portal : null,
    });
    const portal = portalTarget.service;
    const candidates = buildUserIdentityCandidates({
      vzSub: sub,
      legacyAuth0Sub,
      primaryEmail: email,
      vzMail,
    });

    return NextResponse.json(
      {
        ok: true,
        accessToken,
        idToken: idToken || null,
        expiresIn: typeof tokenJson.expires_in === 'number' ? tokenJson.expires_in : 3600,
        user: {
          sub,
          legacyAuth0Sub,
          name: displayName,
          preferredUsername,
          nickname: preferredUsername,
          email,
          vzMail,
          email_verified: Boolean(userInfo?.email_verified ?? idClaims?.email_verified),
          picture: sanitizeHttpsAvatarUrl(userInfo?.picture ?? idClaims?.picture),
          avatarInitials: deriveUserInitials(displayName),
          ownerKey: deriveSsoOwnerKey(sub, portal),
          actorKeyCandidates:
            portal === 'health' ? candidates.actorKeysHealth : candidates.actorKeysFit,
        },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: 'Layanan Akun VZ sedang tidak dapat dijangkau. Coba beberapa saat lagi.',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
