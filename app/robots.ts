import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const allowedPaths = [
    '/',
    '/changelog',
    '/llms.txt',
    '/llms-full.txt',
    '/llvm.txt',
    '/llvm-full.txt',
    '/humans.txt',
    '/api/og',
    '/api/icon',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: allowedPaths,
        disallow: ['/api/private/'],
      },
      {
        userAgent: [
          'GPTBot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'ClaudeBot',
          'Claude-Web',
          'PerplexityBot',
          'Google-Extended',
          'Googlebot',
          'Applebot-Extended',
          'CCBot',
        ],
        allow: allowedPaths,
      },
    ],
    sitemap: ['https://fit.vz.gay/sitemap.xml', 'https://health.vz.gay/sitemap.xml'],
  };
}
