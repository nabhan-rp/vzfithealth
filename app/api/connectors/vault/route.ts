import { NextRequest, NextResponse } from 'next/server';
import {
  checkApiRateLimit,
  deriveSsoOwnerKey,
  validateApiRequestSecurity,
  verifyVzBearerToken,
  VZ_CLIENT_HEADER_NAME,
} from '@/lib/vzAccountsAuth';
import {
  deleteEncryptedConnectorVar,
  isValidConnectorId,
  listUserConnectorVaultSummary,
  saveEncryptedConnectorVars,
} from '@/lib/connectorVault';

export const dynamic = 'force-dynamic';

function extractClientIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  );
}

/**
 * GET /api/connectors/vault
 * Returns the authenticated user's multi-variable connector vault summary.
 * Plaintext secrets are NEVER returned to the browser; only masked previews (••••••••••••abcd) are sent.
 */
export async function GET(req: NextRequest) {
  const clientIp = extractClientIp(req);
  const rate = checkApiRateLimit(`vault_get:${clientIp}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const verified = await verifyVzBearerToken(req.headers.get('authorization'));
  if (!verified) {
    return NextResponse.json(
      { error: 'Autentikasi diperlukan. Silakan masuk dengan Akun VZ.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const actorKey = deriveSsoOwnerKey(verified.sub, 'fit');
  const connectors = await listUserConnectorVaultSummary(
    actorKey,
    undefined,
    verified.actorKeyCandidatesFit
  );

  return NextResponse.json(
    {
      actorKey,
      encryptionAlgorithm: 'AES-256-GCM (PBKDF2-SHA256 100k)',
      connectors,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}

/**
 * POST /api/connectors/vault
 * Encrypts and stores multi-variables for a connector scoped strictly to the authenticated user (`actorKey`).
 */
export async function POST(req: NextRequest) {
  const clientIp = extractClientIp(req);
  const rate = checkApiRateLimit(`vault_post:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const security = validateApiRequestSecurity({
    method: 'POST',
    originHeader: req.headers.get('origin'),
    hostHeader: req.headers.get('x-forwarded-host') || req.headers.get('host'),
    requestedWithHeader: req.headers.get(VZ_CLIENT_HEADER_NAME),
    requireCustomHeader: true,
  });
  if (!security.ok) {
    return NextResponse.json(
      { error: security.reason || 'Forbidden request origin' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const verified = await verifyVzBearerToken(req.headers.get('authorization'));
  if (!verified) {
    return NextResponse.json(
      { error: 'Unauthorized. Please sign in with your Akun VZ.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let body: { providerId?: unknown; vars?: unknown };
  try {
    body = (await req.json()) as { providerId?: unknown; vars?: unknown };
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!isValidConnectorId(body.providerId)) {
    return NextResponse.json(
      { error: 'Invalid connector providerId' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!body.vars || typeof body.vars !== 'object' || Array.isArray(body.vars)) {
    return NextResponse.json(
      { error: 'vars must be a key-value object' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const sanitizedVars: Record<string, string> = {};
  for (const [k, v] of Object.entries(body.vars as Record<string, unknown>)) {
    if (typeof v === 'string' && v.trim().length > 0 && v.trim().length <= 4096) {
      sanitizedVars[k] = v.trim();
    }
  }

  if (Object.keys(sanitizedVars).length === 0) {
    return NextResponse.json(
      { error: 'No non-empty variable values provided' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const actorKey = deriveSsoOwnerKey(verified.sub, 'fit');
  const savedVars = await saveEncryptedConnectorVars({
    actorKey,
    providerId: body.providerId,
    vars: sanitizedVars,
  });

  const connectors = await listUserConnectorVaultSummary(
    actorKey,
    undefined,
    verified.actorKeyCandidatesFit
  );

  return NextResponse.json(
    {
      ok: true,
      actorKey,
      providerId: body.providerId,
      savedCount: savedVars.length,
      savedVars,
      connectors,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}

/**
 * DELETE /api/connectors/vault
 * Deletes either a single variable (`varKey`) or all variables + disconnects a connector (`providerId`)
 * for the authenticated user (`actorKey`).
 */
export async function DELETE(req: NextRequest) {
  const clientIp = extractClientIp(req);
  const rate = checkApiRateLimit(`vault_del:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const security = validateApiRequestSecurity({
    method: 'DELETE',
    originHeader: req.headers.get('origin'),
    hostHeader: req.headers.get('x-forwarded-host') || req.headers.get('host'),
    requestedWithHeader: req.headers.get(VZ_CLIENT_HEADER_NAME),
    requireCustomHeader: true,
  });
  if (!security.ok) {
    return NextResponse.json(
      { error: security.reason || 'Forbidden request origin' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const verified = await verifyVzBearerToken(req.headers.get('authorization'));
  if (!verified) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const queryProvider = req.nextUrl.searchParams.get('providerId');
  const queryVarKey = req.nextUrl.searchParams.get('varKey') || undefined;

  let providerIdRaw: unknown = queryProvider;
  let varKeyRaw: string | undefined = queryVarKey;

  if (!providerIdRaw) {
    try {
      const body = (await req.json()) as { providerId?: unknown; varKey?: unknown };
      providerIdRaw = body.providerId;
      if (typeof body.varKey === 'string') varKeyRaw = body.varKey;
    } catch {
      // ignore empty body
    }
  }

  if (!isValidConnectorId(providerIdRaw)) {
    return NextResponse.json(
      { error: 'Invalid providerId' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const actorKey = deriveSsoOwnerKey(verified.sub, 'fit');
  const deletedCount = await deleteEncryptedConnectorVar({
    actorKey,
    providerId: providerIdRaw,
    varKey: varKeyRaw,
  });

  const connectors = await listUserConnectorVaultSummary(
    actorKey,
    undefined,
    verified.actorKeyCandidatesFit
  );

  return NextResponse.json(
    {
      ok: true,
      deletedCount,
      connectors,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
