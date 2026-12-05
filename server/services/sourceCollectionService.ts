import type { ResearchSource, SourceType } from '../../src/types/marketmind';
import { isSafePublicHttpUrl, logServerEvent, makeId, sanitizeText } from '../utils/validation';

interface CollectedSourceDraft {
  sourceName: string;
  sourceURL?: string;
  sourceType: SourceType;
  publicationDate?: string;
  retrievedAt: string;
  contentSummary: string;
  verificationStatus: 'verified' | 'user_provided' | 'demo_illustrative' | 'unavailable';
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseRssItems(xml: string, limit = 8): Array<{ title: string; link: string; pubDate: string; description: string }> {
  const items: Array<{ title: string; link: string; pubDate: string; description: string }> = [];
  const itemRegex = /<(?:item|entry)[\s>]([\s\S]*?)<\/(?:item|entry)>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || block.match(/<link[^>]+href=["']([^"']+)["']/i);
    const dateMatch =
      block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) ||
      block.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) ||
      block.match(/<published[^>]*>([\s\S]*?)<\/published>/i);
    const descMatch =
      block.match(/<description[^>]*>([\s\S]*?)<\/description>/i) ||
      block.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i);

    const title = decodeXmlEntities(titleMatch?.[1] || '');
    const link = decodeXmlEntities(linkMatch?.[1] || '');
    const pubDate = decodeXmlEntities(dateMatch?.[1] || '');
    const description = decodeXmlEntities(descMatch?.[1] || '');

    if (title) {
      items.push({ title, link, pubDate, description });
    }
  }
  return items;
}

export async function fetchRssFeedSources(feedUrl: string, feedLabel: string): Promise<CollectedSourceDraft[]> {
  const retrievedAt = new Date().toISOString();
  if (!isSafePublicHttpUrl(feedUrl)) {
    return [
      {
        sourceName: feedLabel,
        sourceURL: feedUrl,
        sourceType: 'rss',
        retrievedAt,
        contentSummary: 'Feed URL rejected by security policy (must be a public http/https URL).',
        verificationStatus: 'unavailable',
      },
    ];
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'MarketMindAI-ResearchBot/1.0',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return [
        {
          sourceName: feedLabel,
          sourceURL: feedUrl,
          sourceType: 'rss',
          retrievedAt,
          contentSummary: `RSS feed returned HTTP ${response.status}; source marked unavailable.`,
          verificationStatus: 'unavailable',
        },
      ];
    }

    const xml = await response.text();
    const items = parseRssItems(xml, 6);
    if (items.length === 0) {
      return [
        {
          sourceName: feedLabel,
          sourceURL: feedUrl,
          sourceType: 'rss',
          retrievedAt,
          contentSummary: 'RSS feed responded without parseable items.',
          verificationStatus: 'unavailable',
        },
      ];
    }

    return items.map((item) => ({
      sourceName: sanitizeText(item.title, 180),
      sourceURL: isSafePublicHttpUrl(item.link) ? item.link : feedUrl,
      sourceType: 'rss',
      publicationDate: sanitizeText(item.pubDate, 48) || retrievedAt.slice(0, 10),
      retrievedAt,
      contentSummary: sanitizeText(item.description || item.title, 2000),
      verificationStatus: 'verified',
    }));
  } catch (error) {
    logServerEvent('warn', 'rss_fetch_failed', {
      feedLabel,
      error: error instanceof Error ? error.message : 'unknown',
    });
    return [
      {
        sourceName: feedLabel,
        sourceURL: feedUrl,
        sourceType: 'rss',
        retrievedAt,
        contentSummary: `RSS feed could not be reached (${error instanceof Error ? error.message : 'network error'}).`,
        verificationStatus: 'unavailable',
      },
    ];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchNewsApiSources(query: string): Promise<CollectedSourceDraft[]> {
  const apiKey = process.env.NEWS_API_KEY?.trim();
  const retrievedAt = new Date().toISOString();

  if (!apiKey) {
    return [];
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&pageSize=6&sortBy=publishedAt&language=en`;
    const response = await fetch(url, {
      headers: { 'X-Api-Key': apiKey },
      signal: controller.signal,
    });

    if (!response.ok) {
      return [
        {
          sourceName: 'Authorized News API',
          sourceType: 'news_api',
          retrievedAt,
          contentSummary: `News API responded with HTTP ${response.status}; skipped.`,
          verificationStatus: 'unavailable',
        },
      ];
    }

    const data = (await response.json()) as {
      articles?: Array<{
        title?: string;
        url?: string;
        publishedAt?: string;
        description?: string;
        source?: { name?: string };
      }>;
    };

    return (data.articles || [])
      .filter((a) => a.title)
      .map((a) => ({
        sourceName: sanitizeText(`${a.source?.name || 'News'}: ${a.title}`, 190),
        sourceURL: a.url && isSafePublicHttpUrl(a.url) ? a.url : undefined,
        sourceType: 'news_api' as const,
        publicationDate: a.publishedAt ? a.publishedAt.slice(0, 10) : retrievedAt.slice(0, 10),
        retrievedAt,
        contentSummary: sanitizeText(a.description || a.title || '', 2000),
        verificationStatus: 'verified' as const,
      }));
  } catch (error) {
    logServerEvent('warn', 'news_api_fetch_failed', {
      error: error instanceof Error ? error.message : 'unknown',
    });
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPublicUrlSource(rawUrl: string): Promise<CollectedSourceDraft> {
  const retrievedAt = new Date().toISOString();
  if (!isSafePublicHttpUrl(rawUrl)) {
    throw new Error('URL must be a valid public http:// or https:// address.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(rawUrl, {
      headers: {
        'User-Agent': 'MarketMindAI-ResearchBot/1.0',
        Accept: 'text/html, text/plain, application/json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        sourceName: rawUrl,
        sourceURL: rawUrl,
        sourceType: 'url_fetch',
        retrievedAt,
        contentSummary: `Target URL returned HTTP ${response.status}; access restricted or unavailable.`,
        verificationStatus: 'unavailable',
      };
    }

    const rawText = await response.text();
    const titleMatch = rawText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = sanitizeText(decodeXmlEntities(titleMatch?.[1] || rawUrl), 180);
    const cleanedBody = sanitizeText(
      rawText
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' '),
      4000
    );

    return {
      sourceName: sanitizeText(title || rawUrl, 200),
      sourceURL: rawUrl,
      sourceType: 'url_fetch',
      publicationDate: retrievedAt.slice(0, 10),
      retrievedAt,
      contentSummary: cleanedBody || 'Page retrieved, but no readable text body was found.',
      verificationStatus: 'user_provided',
    };
  } finally {
    clearTimeout(timer);
  }
}

export function deduplicateSources(sources: ResearchSource[]): ResearchSource[] {
  const seen = new Set<string>();
  const deduped: ResearchSource[] = [];

  for (const src of sources) {
    const key = `${(src.sourceURL || '').toLowerCase()}|${src.sourceName.toLowerCase().trim()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(src);
  }
  return deduped;
}

export async function collectProjectSources(params: {
  projectId: string;
  userId: string;
  product: string;
  industry: string;
  country: string;
  existingSources: ResearchSource[];
}): Promise<ResearchSource[]> {
  const query = `${params.product} ${params.industry} ${params.country}`.trim();
  const googleNewsRss = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;

  const [rssDrafts, newsApiDrafts] = await Promise.all([
    fetchRssFeedSources(googleNewsRss, `Public News RSS: ${query}`),
    fetchNewsApiSources(query),
  ]);

  const nowIso = new Date().toISOString();
  const newSources: ResearchSource[] = [...rssDrafts, ...newsApiDrafts].map((draft) => ({
    sourceId: makeId('src'),
    projectId: params.projectId,
    userId: params.userId,
    sourceName: draft.sourceName,
    sourceURL: draft.sourceURL,
    sourceType: draft.sourceType,
    publicationDate: draft.publicationDate,
    retrievedAt: draft.retrievedAt,
    contentSummary: draft.contentSummary,
    verificationStatus: draft.verificationStatus,
    createdAt: nowIso,
  }));

  return deduplicateSources([...params.existingSources, ...newSources]);
}
