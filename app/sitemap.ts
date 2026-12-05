import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const fitPages = ['/', '/bmi', '/workouts', '/connectors', '/community'];
  const healthPages = ['/', '/feeds', '/recovery', '/checkin', '/directory'];
  const crawlerPaths = ['/llms.txt', '/llms-full.txt', '/llvm.txt', '/llvm-full.txt'];

  return [
    ...fitPages.map((path) => ({
      url: `https://fit.vz.gay${path}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: path === '/' ? 1 : 0.9,
    })),
    ...healthPages.map((path) => ({
      url: `https://health.vz.gay${path}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: path === '/' ? 1 : 0.9,
    })),
    ...crawlerPaths.map((path) => ({
      url: `https://fit.vz.gay${path}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...crawlerPaths.map((path) => ({
      url: `https://health.vz.gay${path}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ];
}
