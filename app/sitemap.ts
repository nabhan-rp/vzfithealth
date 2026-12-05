import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: 'https://fit.vz.gay/',
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://health.vz.gay/',
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://fit.vz.gay/llms.txt',
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: 'https://fit.vz.gay/llms-full.txt',
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: 'https://fit.vz.gay/llvm.txt',
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: 'https://fit.vz.gay/llvm-full.txt',
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: 'https://health.vz.gay/llms.txt',
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: 'https://health.vz.gay/llms-full.txt',
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: 'https://health.vz.gay/llvm.txt',
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: 'https://health.vz.gay/llvm-full.txt',
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
  ];
}
