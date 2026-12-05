import React from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CompetitorRecord, CustomerSentimentOutput, TrendAnalysisOutput } from '../types/marketmind';

export function SentimentDistributionChart({ sentiment }: { sentiment: CustomerSentimentOutput }) {
  const { positive, negative, neutral, totalAnalyzed } = sentiment.distribution;
  if (totalAnalyzed === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
        No customer review data available to plot sentiment distribution.
      </div>
    );
  }

  const data = [
    { name: 'Positive', value: positive, color: '#0D9488' },
    { name: 'Neutral', value: neutral, color: '#64748B' },
    { name: 'Negative', value: negative, color: '#DC2626' },
  ];

  return (
    <div className="h-64 w-full" data-testid="sentiment-chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={56}
            outerRadius={88}
            paddingAngle={3}
            isAnimationActive={false}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(val) => [`${val}%`, 'Share']}
            contentStyle={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '12px',
            }}
          />
          <Legend verticalAlign="bottom" height={32} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendForecastChart({ trend }: { trend: TrendAnalysisOutput }) {
  if (!trend.hasSufficientHistoricalData || trend.historicalSeries.length === 0) {
    return (
      <div className="p-6 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-sm space-y-2">
        <p className="font-medium text-slate-800 dark:text-slate-200">
          Quantitative forecast chart unavailable
        </p>
        <p className="text-slate-600 dark:text-slate-400">
          {trend.dataLimitations}
        </p>
      </div>
    );
  }

  return (
    <div className="h-72 w-full" data-testid="trend-chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={trend.historicalSeries} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
          <XAxis dataKey="period" tick={{ fontSize: 12 }} stroke="#64748b" />
          <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
          <Tooltip
            contentStyle={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '12px',
            }}
          />
          <Legend />
          <Area
            type="monotone"
            dataKey="actualValue"
            name="Historical Data"
            stroke="#2563EB"
            fill="#2563EB"
            fillOpacity={0.14}
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="forecastValue"
            name="Estimated Projection"
            stroke="#7C3AED"
            strokeDasharray="5 5"
            strokeWidth={2}
            dot={{ r: 4 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CompetitorFeatureChart({ competitors }: { competitors: CompetitorRecord[] }) {
  const comparable = competitors.filter((c) => c.features.length > 0);
  if (comparable.length < 2) {
    return (
      <div className="p-6 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
        At least two competitors with documented feature attributes are required before plotting a comparison chart.
      </div>
    );
  }

  const data = comparable.map((c) => ({
    name: c.name.split('(')[0].trim().slice(0, 18),
    featureCount: c.features.length,
    sourceCount: c.sourceReferences.length,
  }));

  return (
    <div className="h-64 w-full" data-testid="competitor-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#64748b" />
          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
          <Tooltip
            contentStyle={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '12px',
            }}
          />
          <Legend />
          <Bar dataKey="featureCount" name="Tracked Capabilities" fill="#2563EB" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="sourceCount" name="Supporting Sources" fill="#0D9488" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
