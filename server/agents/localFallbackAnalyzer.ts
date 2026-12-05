import type { SentimentLabel, TrendPoint } from '../../src/types/marketmind';

const POSITIVE_WORDS = [
  'great', 'good', 'love', 'smooth', 'fast', 'reliable', 'affordable', 'savings', 'easy',
  'quiet', 'comfortable', 'helpful', 'worth', 'excellent', 'impressive', 'efficient', 'clean',
];

const NEGATIVE_WORDS = [
  'bad', 'poor', 'slow', 'delay', 'broken', 'expensive', 'issue', 'problem', 'complaint',
  'frustrating', 'worst', 'drop', 'fail', 'glitch', 'wait', 'rude', 'defect', 'overpriced',
];

export function classifyReviewDeterministic(text: string): { sentiment: SentimentLabel; themes: string[] } {
  const lower = text.toLowerCase();
  let pos = 0;
  let neg = 0;

  for (const w of POSITIVE_WORDS) {
    if (lower.includes(w)) pos++;
  }
  for (const w of NEGATIVE_WORDS) {
    if (lower.includes(w)) neg++;
  }

  let sentiment: SentimentLabel = 'neutral';
  if (pos > neg) sentiment = 'positive';
  else if (neg > pos) sentiment = 'negative';

  const themeRules: Array<[RegExp, string]> = [
    [/price|cost|expensive|cheap|value|emi/i, 'Pricing & Value'],
    [/battery|charge|charging|range|km/i, 'Battery & Range'],
    [/service|support|warranty|repair|dealer/i, 'After-Sales & Support'],
    [/quality|build|design|comfort|smooth/i, 'Build & Ride Quality'],
    [/app|software|screen|update|bug|glitch/i, 'Software & Connectivity'],
    [/delivery|wait|delay|shipping/i, 'Delivery & Availability'],
  ];

  const themes = themeRules.filter(([re]) => re.test(lower)).map(([, label]) => label);
  if (themes.length === 0) themes.push('General Product Feedback');

  return { sentiment, themes };
}

export function extractNumericSeriesFromTexts(texts: string[]): TrendPoint[] {
  const points: TrendPoint[] = [];
  const linePattern = /\b(20\d{2}(?:\s*Q[1-4]|-\d{2})?)\b[^\d\n]{0,20}(\d+(?:\.\d+)?)/gi;

  for (const text of texts) {
    let match: RegExpExecArray | null;
    while ((match = linePattern.exec(text)) !== null && points.length < 16) {
      const value = Number(match[2]);
      if (Number.isFinite(value)) {
        points.push({ period: match[1].trim(), actualValue: value, unit: 'Reported Metric' });
      }
    }
  }
  return points;
}
