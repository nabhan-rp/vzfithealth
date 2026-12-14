import type {
  HealthFeedItem,
  HealthFeedScope,
  HealthFeedSourceStatus,
  HealthFeedsPayload,
} from './types';

export interface HealthFeedSourceDef {
  id: string;
  name: string;
  scope: HealthFeedScope;
  portalUrl: string;
  endpoint: string;
  category: string;
  limit: number;
}

/**
 * Locked server-side allowlist of official public health ministries and verified medical RSS feeds.
 * Client-supplied URLs are never accepted (anti-SSRF, following vzgreen/worker/feeds.ts).
 */
export const OFFICIAL_HEALTH_FEED_SOURCES: HealthFeedSourceDef[] = [
  {
    id: 'kemkes-sehatnegeriku',
    name: 'Kementerian Kesehatan RI (Sehat Negeriku)',
    scope: 'national_gov',
    portalUrl: 'https://sehatnegeriku.kemkes.go.id',
    endpoint: 'https://sehatnegeriku.kemkes.go.id/feed/',
    category: 'Kemenkes RI',
    limit: 6,
  },
  {
    id: 'antara-kesehatan',
    name: 'ANTARA News · Kanal Kesehatan',
    scope: 'national_gov',
    portalUrl: 'https://www.antaranews.com/lifestyle/kesehatan',
    endpoint: 'https://www.antaranews.com/rss/kesehatan.xml',
    category: 'Kesehatan Nasional',
    limit: 5,
  },
  {
    id: 'who-news',
    name: 'World Health Organization (WHO Newsroom)',
    scope: 'global_authority',
    portalUrl: 'https://www.who.int/news',
    endpoint: 'https://www.who.int/rss-feeds/news-english.xml',
    category: 'WHO Global',
    limit: 5,
  },
  {
    id: 'nih-medlineplus',
    name: 'NIH MedlinePlus · Health Updates',
    scope: 'medical_research',
    portalUrl: 'https://medlineplus.gov',
    endpoint: 'https://medlineplus.gov/feeds/whatsnew.xml',
    category: 'MedlinePlus NIH',
    limit: 5,
  },
  {
    id: 'cdc-public-health',
    name: 'CDC Public Health Media',
    scope: 'global_authority',
    portalUrl: 'https://www.cdc.gov',
    endpoint: 'https://tools.cdc.gov/api/v2/resources/media/132608.rss',
    category: 'CDC Advisory',
    limit: 4,
  },
  {
    id: 'nimh-mental-health',
    name: 'NIMH (NIH) · Kesehatan Jiwa & Riset',
    scope: 'mental_health',
    portalUrl: 'https://www.nimh.nih.gov/news',
    endpoint: 'https://www.nimh.nih.gov/site-info/rss-feeds/science-updates.xml',
    category: 'Kesehatan Jiwa · NIMH',
    limit: 5,
  },
];

export const CURATED_FALLBACK_HEALTH_ITEMS: HealthFeedItem[] = [
  {
    id: 'fallback-kemkes-mental-1',
    sourceId: 'kemkes-sehatnegeriku',
    sourceName: 'Kementerian Kesehatan RI (Sehat Negeriku)',
    scope: 'mental_health',
    title: 'Pentingnya Deteksi Dini Stres, Kecemasan, dan Akses Konseling Kesehatan Jiwa di Layanan Primer',
    summary:
      'Kementerian Kesehatan RI mendorong masyarakat mengenali tanda awal kelelahan mental, menjaga kualitas tidur, serta memanfaatkan layanan konseling resmi healing119.id dan Puskesmas tanpa stigma.',
    url: 'https://healing119.id/',
    publishedAt: '2026-12-10T08:00:00.000Z',
    category: 'Kesehatan Jiwa · Kemenkes RI',
  },
  {
    id: 'fallback-nimh-mental-1',
    sourceId: 'nimh-mental-health',
    sourceName: 'NIMH (NIH) · Kesehatan Jiwa & Riset',
    scope: 'mental_health',
    title: 'Caring for Your Mental Health: Evidence-Based Stress Management, Sleep & Self-Care',
    summary:
      'National Institute of Mental Health (NIH) highlights practical daily habits — paced breathing, consistent sleep schedules, social connection, and timely professional support — to strengthen psychological resilience.',
    url: 'https://www.nimh.nih.gov/health/topics/caring-for-your-mental-health',
    publishedAt: '2026-12-09T11:30:00.000Z',
    category: 'Kesehatan Jiwa · NIMH',
  },
  {
    id: 'fallback-who-mental-1',
    sourceId: 'who-news',
    sourceName: 'World Health Organization (WHO Newsroom)',
    scope: 'mental_health',
    title: 'WHO Mental Health & Stress Guide: Practical Grounding and Community Peer Support',
    summary:
      'WHO evidence-based stress management recommendations emphasize sensory grounding, slow exhalation breathing, value-aligned daily routines, and stigma-free community care.',
    url: 'https://www.who.int/health-topics/mental-health',
    publishedAt: '2026-12-08T09:15:00.000Z',
    category: 'Kesehatan Jiwa · WHO',
  },
  {
    id: 'fallback-kemkes-1',
    sourceId: 'kemkes-sehatnegeriku',
    sourceName: 'Kementerian Kesehatan RI (Sehat Negeriku)',
    scope: 'national_gov',
    title: 'Panduan Aktivitas Fisik 150 Menit per Minggu dan Pencegahan Penyakit Tidak Menular',
    summary:
      'Kementerian Kesehatan RI menekankan kombinasi latihan aerobik intensitas sedang minimal 150 menit per minggu, penguatan otot 2 kali sepekan, serta pemantauan IMT secara berkala.',
    url: 'https://sehatnegeriku.kemkes.go.id/',
    publishedAt: '2026-12-04T07:30:00.000Z',
    category: 'Kemenkes RI',
  },
  {
    id: 'fallback-kemkes-2',
    sourceId: 'kemkes-sehatnegeriku',
    sourceName: 'Kementerian Kesehatan RI (Sehat Negeriku)',
    scope: 'national_gov',
    title: 'Pedoman Gizi Seimbang Isi Piringku dan Pembatasan Gula, Garam, Lemak Harian',
    summary:
      'Anjuran batas konsumsi harian G4G1L5 (gula maksimal 50 g, garam 5 g, lemak 67 g) guna menjaga tekanan darah, profil lipid, dan kestabilan berat badan.',
    url: 'https://ayosehat.kemkes.go.id/',
    publishedAt: '2026-12-03T10:15:00.000Z',
    category: 'Kemenkes RI',
  },
  {
    id: 'fallback-who-1',
    sourceId: 'who-news',
    sourceName: 'World Health Organization (WHO Newsroom)',
    scope: 'global_authority',
    title: 'WHO Guidelines on Physical Activity, Sedentary Behaviour, and Community Mental Health Support',
    summary:
      'Updated public health evidence highlights how regular movement, restorative sleep hygiene, and peer-based community support accelerate long-term physical and psychological recovery.',
    url: 'https://www.who.int/news',
    publishedAt: '2026-12-03T06:00:00.000Z',
    category: 'WHO Global',
  },
  {
    id: 'fallback-medline-1',
    sourceId: 'nih-medlineplus',
    sourceName: 'NIH MedlinePlus · Health Updates',
    scope: 'medical_research',
    title: 'Safe Return to Exercise After Musculoskeletal Injury or Respiratory Illness',
    summary:
      'Clinical rehabilitation guidance recommends graded progression in volume before intensity, daily resting heart rate tracking, and hydration monitoring during recovery.',
    url: 'https://medlineplus.gov/exerciseandphysicalfitness.html',
    publishedAt: '2026-12-02T14:20:00.000Z',
    category: 'MedlinePlus NIH',
  },
  {
    id: 'fallback-antara-1',
    sourceId: 'antara-kesehatan',
    sourceName: 'ANTARA News · Kanal Kesehatan',
    scope: 'national_gov',
    title: 'Antisipasi Kualitas Udara Perkotaan: Waktu Terbaik Olahraga Luar Ruang dan Perlindungan Pernapasan',
    summary:
      'Dokter spesialis paru menyarankan pemantauan indeks AQI serta PM2.5 sebelum berlari pagi, serta pemanfaatan latihan dalam ruang ketika kualitas udara menurun.',
    url: 'https://www.antaranews.com/lifestyle/kesehatan',
    publishedAt: '2026-12-02T04:45:00.000Z',
    category: 'Kesehatan Nasional',
  },
  {
    id: 'fallback-cdc-1',
    sourceId: 'cdc-public-health',
    sourceName: 'CDC Public Health Media',
    scope: 'global_authority',
    title: 'Sleep Duration, Stress Regulation, and Cardiometabolic Recovery Essentials',
    summary:
      'Consistent 7–9 hour sleep schedules and daily stress check-ins measurably improve heart-rate variability, immune resilience, and adherence to healthy habits.',
    url: 'https://www.cdc.gov/sleep/',
    publishedAt: '2026-12-01T16:10:00.000Z',
    category: 'CDC Advisory',
  },
];

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeExternalHttpUrl(rawUrl: string, fallbackUrl: string): string {
  const cleaned = rawUrl
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .trim();
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore malformed URL
  }
  return fallbackUrl;
}

function extractTag(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? match[1] : '';
}

function extractAtomLink(block: string): string {
  const hrefMatch = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i);
  if (hrefMatch) return hrefMatch[1];
  return extractTag(block, 'link');
}

/**
 * Parses standard RSS 2.0 (<item>) and Atom (<entry>) XML documents into normalized HealthFeedItems.
 */
export function parseRssOrAtomXml(
  xml: string,
  source: HealthFeedSourceDef
): HealthFeedItem[] {
  if (!xml || typeof xml !== 'string') return [];

  const blocks: string[] = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi);
  if (itemMatches && itemMatches.length > 0) {
    blocks.push(...itemMatches);
  } else {
    const entryMatches = xml.match(/<entry\b[\s\S]*?<\/entry>/gi);
    if (entryMatches && entryMatches.length > 0) {
      blocks.push(...entryMatches);
    }
  }

  const parsed: HealthFeedItem[] = [];
  for (let i = 0; i < blocks.length && parsed.length < source.limit; i++) {
    const block = blocks[i];
    const title = decodeHtmlEntities(extractTag(block, 'title'));
    if (!title) continue;

    const rawDesc =
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      extractTag(block, 'content:encoded') ||
      extractTag(block, 'content');
    const summaryFull = decodeHtmlEntities(rawDesc);
    const summary =
      summaryFull.length > 210 ? `${summaryFull.slice(0, 207).trim()}...` : summaryFull;

    const rawLink = extractAtomLink(block);
    const url = sanitizeExternalHttpUrl(rawLink, source.portalUrl);

    const rawDate =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'published') ||
      extractTag(block, 'updated') ||
      extractTag(block, 'dc:date');
    const parsedTs = rawDate ? Date.parse(decodeHtmlEntities(rawDate)) : NaN;
    const publishedAt = !Number.isNaN(parsedTs)
      ? new Date(parsedTs).toISOString()
      : new Date().toISOString();

    parsed.push({
      id: `${source.id}-${i}-${title.slice(0, 18).replace(/[^a-z0-9]/gi, '').toLowerCase()}`,
      sourceId: source.id,
      sourceName: source.name,
      scope: source.scope,
      title,
      summary:
        summary ||
        `Artikel resmi dari ${source.name}. Klik untuk membaca publikasi selengkapnya di portal resmi.`,
      url,
      publishedAt,
      category: source.category,
    });
  }

  return parsed;
}

async function fetchXmlWithTimeout(url: string, timeoutMs = 4500): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'VZHealth-RSSAggregator/1.0 (+https://health.vz.gay)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
      },
      next: { revalidate: 900 },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function aggregateOfficialHealthFeeds(): Promise<HealthFeedsPayload> {
  const results = await Promise.all(
    OFFICIAL_HEALTH_FEED_SOURCES.map(async (source) => {
      const xml = await fetchXmlWithTimeout(source.endpoint);
      const liveItems = xml ? parseRssOrAtomXml(xml, source) : [];
      if (liveItems.length > 0) {
        return {
          items: liveItems,
          status: {
            id: source.id,
            name: source.name,
            scope: source.scope,
            portalUrl: source.portalUrl,
            status: 'live' as const,
            count: liveItems.length,
          },
        };
      }
      const fallbackItems = CURATED_FALLBACK_HEALTH_ITEMS.filter(
        (item) => item.sourceId === source.id
      );
      return {
        items: fallbackItems,
        status: {
          id: source.id,
          name: source.name,
          scope: source.scope,
          portalUrl: source.portalUrl,
          status: 'fallback' as const,
          count: fallbackItems.length,
        },
      };
    })
  );

  const items: HealthFeedItem[] = [];
  const sources: HealthFeedSourceStatus[] = [];

  for (const res of results) {
    items.push(...res.items);
    sources.push(res.status);
  }

  items.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  return {
    fetchedAt: new Date().toISOString(),
    items,
    sources,
  };
}
