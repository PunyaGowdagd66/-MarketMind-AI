import PDFDocument from 'pdfkit';
import type { ResearchBundle, ResearchReport } from '../../src/types/marketmind';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateResearchCsv(bundle: ResearchBundle): string {
  const rows: string[][] = [];

  rows.push(['MarketMind AI Structured Research Export']);
  rows.push(['Project Title', bundle.project.title]);
  rows.push(['Product', bundle.project.product]);
  rows.push(['Industry', bundle.project.industry]);
  rows.push(['Country', bundle.project.country]);
  rows.push(['Data Mode', bundle.project.dataMode === 'demo_sample' ? 'DEMO DATA (Illustrative)' : 'Research Run']);
  rows.push(['Generated At', new Date().toISOString()]);
  rows.push([]);

  rows.push(['--- COMPETITOR COMPARISON ---']);
  rows.push(['Name', 'Category', 'Published Pricing', 'Positioning', 'Key Features', 'Sources']);
  for (const comp of bundle.competitors) {
    rows.push([
      comp.name,
      comp.category || '',
      comp.publishedPricing,
      comp.positioning || '',
      comp.features.join('; '),
      comp.sourceReferences.join('; '),
    ]);
  }
  rows.push([]);

  rows.push(['--- CUSTOMER FEEDBACK SENTIMENT ---']);
  rows.push(['Sentiment', 'Themes', 'Review Text', 'Source Reference']);
  for (const fb of bundle.feedback) {
    rows.push([fb.sentiment, fb.themes.join('; '), fb.reviewText, fb.sourceReference]);
  }
  rows.push([]);

  rows.push(['--- MARKET TRENDS ---']);
  rows.push(['Trend Name', 'Direction', 'Observations', 'Forecast', 'Assumptions', 'Confidence Explanation']);
  for (const tr of bundle.trends) {
    rows.push([tr.trendName, tr.trendDirection, tr.observations, tr.forecast, tr.assumptions, tr.confidenceExplanation]);
  }
  rows.push([]);

  rows.push(['--- SOURCES ---']);
  rows.push(['Source Name', 'Type', 'URL', 'Publication Date', 'Retrieved At', 'Verification Status']);
  for (const src of bundle.sources) {
    rows.push([
      src.sourceName,
      src.sourceType,
      src.sourceURL || '',
      src.publicationDate || '',
      src.retrievedAt,
      src.verificationStatus,
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function generateResearchPdfBuffer(bundle: ResearchBundle, report?: ResearchReport): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const content = report?.reportContent || bundle.reports[0]?.reportContent;
    const isDemo = bundle.project.dataMode === 'demo_sample';

    const writeHeading = (num: string, title: string) => {
      doc.moveDown(0.7);
      doc.font('Helvetica-Bold').fontSize(13).fillColor('#0F172A').text(`${num}. ${title}`);
      doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).strokeColor('#CBD5E1').lineWidth(0.75).stroke();
      doc.moveDown(0.35);
    };

    const writeBody = (text: string) => {
      doc.font('Helvetica').fontSize(10).fillColor('#334155').text(text || 'Not available in current dataset.', {
        lineGap: 3,
      });
    };

    const writeBullets = (items: string[]) => {
      if (!items || items.length === 0) {
        writeBody('None recorded.');
        return;
      }
      for (const item of items) {
        doc.font('Helvetica').fontSize(10).fillColor('#334155').text(`• ${item}`, {
          indent: 10,
          lineGap: 2,
        });
      }
    };

    // 1. Title & Metadata
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#1E3A8A').text('MarketMind AI — Market Research Report');
    doc.moveDown(0.25);
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#0F172A').text(bundle.project.title);
    doc.moveDown(0.25);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#475569')
      .text(
        `Product: ${bundle.project.product}  |  Industry: ${bundle.project.industry}  |  Country: ${bundle.project.country}\nTarget Audience: ${bundle.project.targetAudience}\nGenerated: ${new Date().toISOString()}  |  Analysis Engine: ${content?.generatedBy || 'N/A'}`
      );

    if (isDemo) {
      doc.moveDown(0.4);
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#B45309')
        .text('DEMO DATA — Illustrative information, not verified live market data.');
    }

    // 2. Executive Summary
    writeHeading('2', 'Executive Summary');
    writeBody(content?.executiveSummary || 'Executive summary not yet generated.');

    // 3. Research Objective
    writeHeading('3', 'Research Objective');
    writeBody(bundle.project.objective);

    // 4. Market Overview
    writeHeading('4', 'Market Overview');
    writeBody(content?.marketOverview || '');

    // 5. Competitor Comparison
    writeHeading('5', 'Competitor Comparison');
    writeBody(content?.competitorSummary || '');
    doc.moveDown(0.25);
    for (const comp of bundle.competitors) {
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text(`${comp.name} — ${comp.publishedPricing}`);
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#475569')
        .text(`Positioning: ${comp.positioning || 'N/A'} | Features: ${comp.features.join(', ') || 'None listed'}`);
      doc.moveDown(0.2);
    }

    // 6. Customer Sentiment Analysis
    writeHeading('6', 'Customer Sentiment Analysis');
    writeBody(content?.customerSentimentSummary || '');
    if (bundle.feedback.length > 0) {
      doc.moveDown(0.2);
      writeBullets(
        bundle.feedback.slice(0, 6).map((f) => `[${f.sentiment.toUpperCase()}] ${f.reviewText} (${f.sourceReference})`)
      );
    }

    // 7. Trend Analysis
    writeHeading('7', 'Trend Analysis');
    writeBody(content?.trendSummary || '');
    for (const tr of bundle.trends) {
      doc.moveDown(0.2);
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#0F172A')
        .text(`${tr.trendName} (${tr.trendDirection.toUpperCase()})`);
      writeBody(`Observations: ${tr.observations}\nForecast: ${tr.forecast}\nAssumptions: ${tr.assumptions}`);
    }

    // 8. AI Insights
    writeHeading('8', 'AI Insights & Evidence');
    if (content?.insights && content.insights.length > 0) {
      writeBullets(
        content.insights.map((ins) => `[${ins.category.toUpperCase()}] ${ins.title}: ${ins.detail} (Evidence: ${ins.supportingEvidence})`)
      );
    } else {
      writeBody('No insights recorded.');
    }

    // 9. Business Opportunities
    writeHeading('9', 'Business Opportunities');
    writeBullets(content?.opportunities || []);

    // 10. Potential Risks
    writeHeading('10', 'Potential Risks');
    writeBullets(content?.risks || []);

    // 11. Recommendations
    writeHeading('11', 'Strategic Recommendations');
    writeBullets(content?.recommendations || []);

    // 12. Sources and References
    writeHeading('12', 'Sources and References');
    writeBullets(
      bundle.sources.map(
        (s) => `${s.sourceName} [${s.verificationStatus}]${s.sourceURL ? ` — ${s.sourceURL}` : ''} (Retrieved: ${s.retrievedAt})`
      )
    );

    // 13. Limitations and Assumptions
    writeHeading('13', 'Limitations, Assumptions & Forecast Disclaimer');
    writeBullets(content?.researchLimitations || []);
    doc.moveDown(0.3);
    doc
      .font('Helvetica-Oblique')
      .fontSize(9)
      .fillColor('#64748B')
      .text(
        content?.disclaimer ||
          'Disclaimer: Market forecasts and AI-synthesized insights are directional estimates based on available sources and are not guaranteed predictions.'
      );

    doc.end();
  });
}
