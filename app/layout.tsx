import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { VzWorkspaceProvider } from '@/components/VzWorkspaceProvider';
import { normalizeHostname } from '@/lib/hostRouter';
import { resolvePortalBrandFromHeaders } from '@/lib/serviceBrand';
import './globals.css';

async function resolveLayoutContext() {
  const headerList = await headers();
  const actualBrowserHost =
    headerList.get('x-forwarded-host') || headerList.get('host') || 'localhost';
  const portalHostHeader = headerList.get('x-vz-portal-host') || actualBrowserHost;
  const brand = resolvePortalBrandFromHeaders({ hostHeader: portalHostHeader });
  return {
    brand,
    requestHostname: normalizeHostname(actualBrowserHost) || 'localhost',
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { brand } = await resolveLayoutContext();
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
  const { brand } = await resolveLayoutContext();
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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { brand, requestHostname } = await resolveLayoutContext();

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
      <body suppressHydrationWarning>
        <VzWorkspaceProvider
          initialPortal={brand.service}
          requestHostname={requestHostname}
        >
          {children}
        </VzWorkspaceProvider>
      </body>
    </html>
  );
}
