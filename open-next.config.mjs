/**
 * OpenNext Cloudflare Adapter configuration for VZ Fit & VZ Health (2-in-1 Monorepo).
 * Install `@opennextjs/cloudflare` and `wrangler` when deploying to Cloudflare Workers:
 *   npx opennextjs-cloudflare build && npx wrangler deploy
 */
const openNextConfig = {
  default: {
    override: {
      wrapper: 'cloudflare-node',
      converter: 'edge',
      proxyExternalRequest: 'fetch',
      incrementalCache: 'dummy',
      tagCache: 'dummy',
      queue: 'dummy',
    },
  },
  edgeExternals: ['node:crypto'],
  middleware: {
    external: true,
    override: {
      wrapper: 'cloudflare-edge',
      converter: 'edge',
      proxyExternalRequest: 'fetch',
      incrementalCache: 'dummy',
      tagCache: 'dummy',
      queue: 'dummy',
    },
  },
};

export default openNextConfig;
