import { NextRequest, NextResponse } from 'next/server';
import {
  checkApiRateLimit,
  deriveSsoOwnerKey,
  validateApiRequestSecurity,
  verifyVzBearerToken,
  VZ_CLIENT_HEADER_NAME,
} from '@/lib/vzAccountsAuth';
import {
  executeRealWorkerConnectorSync,
  isValidConnectorId,
  listUserConnectorVaultSummary,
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
 * POST /api/connectors/sync
 * Decrypts the authenticated user's stored connector variables inside the Cloudflare Worker runtime
 * and performs a real outbound API sync (Strava v3, Google Fit v1, Fitbit v1, Garmin, Apple Health XML/GPX, VZ Green).
 */
export async function POST(req: NextRequest) {
  const clientIp = extractClientIp(req);
  const rate = checkApiRateLimit(`vault_sync:${clientIp}`, 25, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many sync requests. Please wait a moment.' },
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
      { error: 'Unauthorized. Please sign in with Akun VZ to synchronize connectors.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let body: {
    providerId?: unknown;
    userWeightKg?: unknown;
    xmlOrGpxPayload?: unknown;
  };
  try {
    body = (await req.json()) as {
      providerId?: unknown;
      userWeightKg?: unknown;
      xmlOrGpxPayload?: unknown;
    };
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

  const actorKey = deriveSsoOwnerKey(verified.sub, 'fit');
  const weightKg =
    typeof body.userWeightKg === 'number' && body.userWeightKg >= 25 && body.userWeightKg <= 300
      ? body.userWeightKg
      : 67.2;
  const xmlOrGpxPayload =
    typeof body.xmlOrGpxPayload === 'string' && body.xmlOrGpxPayload.length <= 2_000_000
      ? body.xmlOrGpxPayload
      : undefined;

  const syncResult = await executeRealWorkerConnectorSync({
    actorKey,
    actorKeyCandidates: verified.actorKeyCandidatesFit,
    providerId: body.providerId,
    userWeightKg: weightKg,
    xmlOrGpxPayload,
  });

  const connectors = await listUserConnectorVaultSummary(
    actorKey,
    undefined,
    verified.actorKeyCandidatesFit
  );

  return NextResponse.json(
    {
      ...syncResult,
      actorKey,
      connectors,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
