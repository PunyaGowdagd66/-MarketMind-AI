import { parse as parseCsv } from 'csv-parse/sync';
import { createRequire } from 'node:module';
import type { TrendPoint, UploadedSourcePayload } from '../../src/types/marketmind';
import { sanitizeText } from '../utils/validation';

const require = createRequire(import.meta.url);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/csv',
  'application/vnd.ms-excel',
  'text/plain',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export function validateUploadedFile(file: { originalname: string; mimetype: string; size: number }): string | null {
  if (!file) return 'No file provided.';
  if (file.size <= 0) return 'Uploaded file is empty.';
  if (file.size > MAX_UPLOAD_BYTES) return 'File exceeds maximum allowed size of 10 MB.';

  const ext = file.originalname.split('.').pop()?.toLowerCase() || '';
  const validExt = ['pdf', 'csv', 'txt', 'png', 'jpg', 'jpeg', 'webp'].includes(ext);
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) && !validExt) {
    return 'Unsupported file type. Allowed formats: PDF, CSV, TXT, PNG, JPG, WEBP.';
  }
  return null;
}

export async function parseUploadedDocument(
  file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
  notes?: string
): Promise<UploadedSourcePayload> {
  const ext = file.originalname.split('.').pop()?.toLowerCase() || '';
  const safeName = sanitizeText(file.originalname, 180) || 'uploaded-file';
  const nowIso = new Date().toISOString();

  if (file.mimetype === 'application/pdf' || ext === 'pdf') {
    try {
      const pdfParse = require('pdf-parse/lib/pdf-parse.js') as (buf: Buffer) => Promise<{ text: string; numpages: number }>;
      const result = await pdfParse(file.buffer);
      const extractedText = sanitizeText(result.text.replace(/\s+/g, ' '), 7500);
      if (!extractedText) {
        return {
          sourceName: `${safeName} (PDF, ${result.numpages || 1} pages)`,
          sourceType: 'pdf_upload',
          contentSummary:
            'PDF uploaded, but no selectable text could be extracted (likely a scanned image-only PDF). Please paste key text or upload a CSV/text export.',
          publicationDate: nowIso.slice(0, 10),
          verificationStatus: 'user_provided',
        };
      }
      return {
        sourceName: `${safeName} (${result.numpages || 1} pages)`,
        sourceType: 'pdf_upload',
        contentSummary: extractedText,
        publicationDate: nowIso.slice(0, 10),
        verificationStatus: 'user_provided',
      };
    } catch (error) {
      throw new Error(`Failed to parse PDF document: ${error instanceof Error ? error.message : 'Invalid PDF structure'}`);
    }
  }

  if (file.mimetype === 'text/csv' || file.mimetype === 'application/vnd.ms-excel' || ext === 'csv') {
    const csvText = file.buffer.toString('utf8');
    const records = parseCsv(csvText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    }) as Record<string, string>[];

    const extractedReviews: string[] = [];
    const extractedSeries: TrendPoint[] = [];

    const headers = records.length > 0 ? Object.keys(records[0]) : [];
    const reviewCol = headers.find((h) => /review|feedback|comment|text|opinion|quote/i.test(h));
    const periodCol = headers.find((h) => /date|month|year|quarter|period|time/i.test(h));
    const valueCol = headers.find((h) => /value|sales|units|demand|volume|count|revenue|score|price/i.test(h));

    for (const row of records.slice(0, 100)) {
      if (reviewCol && row[reviewCol]) {
        extractedReviews.push(sanitizeText(row[reviewCol], 500));
      }
      if (periodCol && valueCol && row[periodCol] && row[valueCol]) {
        const numeric = Number(String(row[valueCol]).replace(/[^0-9.-]/g, ''));
        if (Number.isFinite(numeric)) {
          extractedSeries.push({
            period: sanitizeText(row[periodCol], 32),
            actualValue: numeric,
            unit: valueCol,
          });
        }
      }
    }

    const previewLines = records
      .slice(0, 12)
      .map((row) =>
        Object.entries(row)
          .slice(0, 6)
          .map(([k, v]) => `${k}: ${v}`)
          .join(' | ')
      )
      .join('\n');

    return {
      sourceName: `${safeName} (${records.length} CSV rows)`,
      sourceType: 'csv_upload',
      contentSummary: sanitizeText(
        `CSV Columns: ${headers.join(', ')}. Rows: ${records.length}.\nSample rows:\n${previewLines}`,
        7500
      ),
      extractedReviews: extractedReviews.length > 0 ? extractedReviews : undefined,
      extractedSeries: extractedSeries.length > 0 ? extractedSeries : undefined,
      publicationDate: nowIso.slice(0, 10),
      verificationStatus: 'user_provided',
    };
  }

  if (file.mimetype === 'text/plain' || ext === 'txt') {
    const raw = file.buffer.toString('utf8');
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 8)
      .slice(0, 80);

    return {
      sourceName: safeName,
      sourceType: 'customer_review',
      contentSummary: sanitizeText(raw, 7500),
      extractedReviews: lines.length >= 2 ? lines : undefined,
      publicationDate: nowIso.slice(0, 10),
      verificationStatus: 'user_provided',
    };
  }

  if (file.mimetype.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    const userNote = sanitizeText(notes, 1500);
    return {
      sourceName: `${safeName} (Image/Chart Upload)`,
      sourceType: 'image_upload',
      contentSummary: userNote
        ? `Uploaded chart/image (${Math.round(file.size / 1024)} KB, ${file.mimetype}). Automated visual chart OCR is not enabled on the configured text-only Granite endpoint; user-provided description: ${userNote}`
        : `Uploaded chart/image (${Math.round(file.size / 1024)} KB, ${file.mimetype}). Automated visual chart OCR is unavailable because the configured IBM Granite text endpoint does not perform multimodal image OCR. Add a text description or CSV export of the chart values for numerical analysis.`,
      publicationDate: nowIso.slice(0, 10),
      verificationStatus: 'user_provided',
    };
  }

  throw new Error('Unsupported file format.');
}
