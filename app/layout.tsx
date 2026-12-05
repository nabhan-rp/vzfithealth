import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { resolvePortalBrandFromHeaders } from '@/lib/serviceBrand';
import './globals.css';

async function resolveLayoutBrand() {
  const headerList = await headers();
  const hostHeader =
    headerList.get('x-vz-portal-host') ||
    headerList.get('x-forwarded-host') ||
    headerList.get('host') ||
    'fit.vz.gay';
  return resolvePortalBrandFromHeaders({ hostHeader });
}

export async function generateViewport(): Promise<Viewport> {
  const brand = await resolveLayoutBrand();
  return {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: '#FAFAFA' },
      { media: '(prefers-color-scheme: dark)', color: brand.themeColorDark },
    ],
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const brand = await resolveLayoutBrand();
  return {
    metadataBase: new URL(brand.canonicalUrl),
    title: brand.pageTitle,
    description: brand.seoDescription,
    applicationName: brand.brandName,
    keywords: brand.keywords,
    manifest: `/api/pwa-manifest?portal=${brand.service}`,
    alternates: {
      canonical: brand.canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: brand.canonicalUrl,
      siteName: brand.brandName,
      title: brand.pageTitle,
      description: brand.seoDescription,
      images: [
        {
          url: brand.ogImagePath,
          width: 1280,
          height: 720,
          alt: brand.ogImageAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: brand.pageTitle,
      description: brand.seoDescription,
      images: [brand.ogImagePath],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
