import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { VzWorkspaceProvider } from '@/components/VzWorkspaceProvider';
import { normalizeHostname } from '@/lib/hostRouter';
import {
  buildPageMetadata,
  buildPortalJsonLd,
  resolvePortalBrandFromHeaders,
} from '@/lib/serviceBrand';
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
  return buildPageMetadata(brand.service, 'overview');
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { brand, requestHostname } = await resolveLayoutContext();
  const jsonLd = buildPortalJsonLd(brand, 'overview');
  const origin = `https://${brand.host}`;

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          rel="alternate"
          type="text/plain"
          href={`${origin}/llms.txt`}
          title={`${brand.brandName} AI Guide (llms.txt)`}
        />
        <link
          rel="alternate"
          type="text/plain"
          href={`${origin}/llms-full.txt`}
          title={`${brand.brandName} Full AI Reference (llms-full.txt)`}
        />
        <link
          rel="alternate"
          type="text/plain"
          href={`${origin}/llvm.txt`}
          title={`${brand.brandName} AI Alias Guide (llvm.txt)`}
        />
        <link
          rel="alternate"
          type="text/plain"
          href={`${origin}/llvm-full.txt`}
          title={`${brand.brandName} Full AI Alias Reference (llvm-full.txt)`}
        />
        <link rel="author" type="text/plain" href={`${origin}/humans.txt`} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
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
