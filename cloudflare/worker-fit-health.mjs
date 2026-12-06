/**
 * Cloudflare Worker 2-in-1 Entrypoint for VZ Fit (fit.vz.gay) & VZ Health (health.vz.gay).
 * Wraps the OpenNext Cloudflare bundle (.open-next/worker.js) to:
 * 1. Normalize and forward `X-VZ-Portal-Host` from incoming subdomain requests.
 * 2. Expose Cloudflare D1 (`DB_FIT`, `DB_HEALTH`) and KV (`FIT_HEALTH_CACHE_KV`) bindings
 *    to server-side API routes for multi-user AES-256-GCM encrypted connector vaults.
 * 3. Run scheduled Cron warm-ups for Official Health RSS feeds and Open-Meteo caches.
 */
import openNextWorker from '../.open-next/worker.js';

function resolveCanonicalPortalHost(rawHost) {
  const cleaned = String(rawHost || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '');
  if (cleaned === 'health.vz.gay' || cleaned.startsWith('health.')) {
    return 'health.vz.gay';
  }
  return 'fit.vz.gay';
}

const workerHandler = {
  async fetch(request, env, ctx) {
    globalThis.__VZ_CF_ENV__ = env;

    const incomingHost =
      request.headers.get('x-original-host') ||
      request.headers.get('x-forwarded-host') ||
      request.headers.get('host') ||
      'fit.vz.gay';

    const portalHost = resolveCanonicalPortalHost(incomingHost);
    const headers = new Headers(request.headers);
    headers.set('x-vz-portal-host', portalHost);

    const forwardedRequest = new Request(request, { headers });
    return openNextWorker.fetch(forwardedRequest, env, ctx);
  },

  async scheduled(_controller, env, ctx) {
    globalThis.__VZ_CF_ENV__ = env;
    if (!env.WORKER_SELF_REFERENCE) return;
    ctx.waitUntil(
      Promise.allSettled([
        env.WORKER_SELF_REFERENCE.fetch('https://health.vz.gay/api/health-feeds', {
          headers: { 'x-vz-portal-host': 'health.vz.gay' },
        }),
        env.WORKER_SELF_REFERENCE.fetch('https://fit.vz.gay/api/environment?city=jakarta', {
          headers: { 'x-vz-portal-host': 'fit.vz.gay' },
        }),
      ])
    );
  },
};

export default workerHandler;
