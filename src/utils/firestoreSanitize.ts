export const VALID_SOURCE_TYPES = new Set([
  'rss',
  'news_api',
  'industry_report',
  'pdf_upload',
  'csv_upload',
  'customer_review',
  'social_api',
  'url_fetch',
  'image_upload',
  'demo_sample',
]);

export function sanitizeFirestoreValue<T>(value: T): T {
  if (value === null || value === undefined) {
    return null as unknown as T;
  }
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : null) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeFirestoreValue(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeFirestoreValue(v);
      }
    }
    return out as T;
  }
  return value;
}

export function clampNonEmpty(value: unknown, fallback: string, maxLen: number): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return (s || fallback).slice(0, maxLen);
}
