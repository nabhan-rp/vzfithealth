import type { PortalHost, PortalService } from './types';

export const FIT_HOST: PortalHost = 'fit.vz.gay';
export const HEALTH_HOST: PortalHost = 'health.vz.gay';

export interface ResolvedPortalTarget {
  host: PortalHost;
  service: PortalService;
  explicitMatch: boolean;
}

/**
 * Normalizes an incoming Host / X-Forwarded-Host / query override into a bare lowercase hostname.
 */
export function normalizeHostname(raw: string | null | undefined): string {
  if (!raw) return '';
  const first = raw.split(',')[0]?.trim().toLowerCase() ?? '';
  const withoutProtocol = first.replace(/^https?:\/\//, '');
  const withoutPath = withoutProtocol.split('/')[0] ?? '';
  return withoutPath.replace(/:\d+$/, '').trim();
}

/**
 * Resolves which of the 2-in-1 VZ portals (fit.vz.gay vs health.vz.gay) should be served
 * from incoming host headers, query overrides, or pathname prefixes.
 */
export function resolvePortalFromRequest(input: {
  hostHeader?: string | null;
  portalQuery?: string | null;
  hostQuery?: string | null;
  pathname?: string | null;
}): ResolvedPortalTarget {
  const queryPortal = (input.portalQuery ?? '').trim().toLowerCase();
  if (queryPortal === 'health' || queryPortal === 'vzhealth') {
    return { host: HEALTH_HOST, service: 'health', explicitMatch: true };
  }
  if (queryPortal === 'fit' || queryPortal === 'vzfit') {
    return { host: FIT_HOST, service: 'fit', explicitMatch: true };
  }

  const queryHost = normalizeHostname(input.hostQuery);
  if (queryHost === HEALTH_HOST || queryHost.startsWith('health.')) {
    return { host: HEALTH_HOST, service: 'health', explicitMatch: true };
  }
  if (queryHost === FIT_HOST || queryHost.startsWith('fit.')) {
    return { host: FIT_HOST, service: 'fit', explicitMatch: true };
  }

  const pathname = (input.pathname ?? '').trim().toLowerCase();
  if (
    pathname === '/health' ||
    pathname.startsWith('/health/') ||
    pathname === '/feeds' ||
    pathname.startsWith('/feeds/') ||
    pathname === '/recovery' ||
    pathname.startsWith('/recovery/') ||
    pathname === '/checkin' ||
    pathname.startsWith('/checkin/') ||
    pathname === '/directory' ||
    pathname.startsWith('/directory/')
  ) {
    return { host: HEALTH_HOST, service: 'health', explicitMatch: true };
  }
  if (
    pathname === '/fit' ||
    pathname.startsWith('/fit/') ||
    pathname === '/bmi' ||
    pathname.startsWith('/bmi/') ||
    pathname === '/workouts' ||
    pathname.startsWith('/workouts/') ||
    pathname === '/connectors' ||
    pathname.startsWith('/connectors/') ||
    pathname === '/community' ||
    pathname.startsWith('/community/')
  ) {
    return { host: FIT_HOST, service: 'fit', explicitMatch: true };
  }

  const hostname = normalizeHostname(input.hostHeader);
  if (
    hostname === HEALTH_HOST ||
    hostname === 'kesehatan.vz.gay' ||
    hostname.startsWith('health.')
  ) {
    return { host: HEALTH_HOST, service: 'health', explicitMatch: true };
  }
  if (
    hostname === FIT_HOST ||
    hostname === 'olahraga.vz.gay' ||
    hostname.startsWith('fit.')
  ) {
    return { host: FIT_HOST, service: 'fit', explicitMatch: true };
  }

  // Default portal on localhost / preview hosts is VZ Fit (with 1-click portal switcher to VZ Health)
  return { host: FIT_HOST, service: 'fit', explicitMatch: false };
}

export function getHostForService(service: PortalService): PortalHost {
  return service === 'health' ? HEALTH_HOST : FIT_HOST;
}
