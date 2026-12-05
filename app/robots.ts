import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/llms.txt', '/llms-full.txt', '/llvm.txt', '/llvm-full.txt'],
        disallow: ['/api/private/'],
      },
      {
        userAgent: ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'OAI-SearchBot'],
        allow: ['/', '/llms.txt', '/llms-full.txt', '/llvm.txt', '/llvm-full.txt'],
      },
    ],
    sitemap: ['https://fit.vz.gay/sitemap.xml', 'https://health.vz.gay/sitemap.xml'],
  };
}
