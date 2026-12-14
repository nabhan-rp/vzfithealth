import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const fitPages = ['/', '/bmi', '/workouts', '/connectors', '/community', '/changelog'];
  const healthPages = ['/', '/mental', '/checkin', '/recovery', '/feeds', '/directory', '/changelog'];
  const crawlerPaths = [
    '/llms.txt',
    '/llms-full.txt',
    '/llvm.txt',
    '/llvm-full.txt',
    '/humans.txt',
  ];

  return [
    ...fitPages.map((path) => ({
      url: `https://fit.vz.gay${path}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: path === '/' ? 1 : path === '/changelog' ? 0.8 : 0.9,
    })),
    ...healthPages.map((path) => ({
      url: `https://health.vz.gay${path}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: path === '/' ? 1 : path === '/changelog' ? 0.8 : 0.9,
    })),
    ...crawlerPaths.map((path) => ({
      url: `https://fit.vz.gay${path}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...crawlerPaths.map((path) => ({
      url: `https://health.vz.gay${path}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];
}
