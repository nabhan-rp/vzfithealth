import { NextRequest, NextResponse } from 'next/server';
import {
  queryReadOnlyUserSummary,
  resolveSummaryServiceId,
  verifyInternalRpcSecretHeader,
} from '@/lib/internalUserSummary';

export const dynamic = 'force-dynamic';

/**
 * GET /internal/v1/user-summary?serviceId=<fit|health>&domain=<domain>
 * Strictly read-only internal RPC endpoint consumed by myaccount.vz.gay (vzdashboard).
 * Authenticates callers via constant-time comparison of `X-VZ-Internal-Secret` against
 * `env.INTERNAL_RPC_SECRET` and returns only aggregate activity counts (zero sensitive medical data).
 */
export async function GET(req: NextRequest) {
  const secretHeader = req.headers.get('x-vz-internal-secret');
  if (!verifyInternalRpcSecretHeader(secretHeader)) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const serviceId = resolveSummaryServiceId({
    serviceIdParam: req.nextUrl.searchParams.get('serviceId'),
    domainParam: req.nextUrl.searchParams.get('domain'),
  });

  if (!serviceId) {
    return NextResponse.json(
      { error: 'Invalid serviceId parameter. Expected "fit" or "health".' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const vzSub = req.headers.get('x-vz-user-sub');
  const legacyAuth0Sub = req.headers.get('x-vz-legacy-sub');
  const primaryEmail = req.headers.get('x-vz-user-email');
  const vzMail = req.headers.get('x-vz-mail') || req.headers.get('x-vz-user-vzmail');

  const summary = await queryReadOnlyUserSummary({
    serviceId,
    identity: {
      vzSub,
      legacyAuth0Sub,
      primaryEmail,
      vzMail,
    },
  });

  return NextResponse.json(summary, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
