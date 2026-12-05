import type {
  AgentResult,
  CompetitorRecord,
  CustomerFeedback,
  MarketAlert,
  MarketTrend,
  ReportContent,
  ResearchBundle,
  ResearchProject,
  ResearchReport,
  ResearchSource,
} from '../../src/types/marketmind';

export const DEMO_DISCLAIMER_BANNER =
  'DEMO DATA — Illustrative information, not verified live market data.';

export function createDemoElectricScooterBundle(userId = 'demo_user'): ResearchBundle {
  const now = '2026-11-28T10:00:00.000Z';
  const projectId = 'demo_escooter_india_2026';

  const project: ResearchProject = {
    projectId,
    userId,
    title: 'Electric Scooter Market Research — India',
    product: 'Urban Commuter Electric Scooters',
    industry: 'Electric Mobility (2-Wheelers)',
    country: 'India',
    targetAudience: 'Urban commuters (ages 22–42) in Tier 1 & Tier 2 cities',
    objective:
      'Understand market opportunities, competitor positioning, customer feedback themes, and multi-quarter adoption trends before launching an urban commuter e-scooter brand in India.',
    competitorNames: 'Ola Electric, Ather Energy, TVS iQube, Bajaj Chetak',
    instructions:
      'Focus on battery reliability, charging infrastructure gaps, total cost of ownership, and FAME/EMPS subsidy sensitivity.',
    status: 'completed',
    dataMode: 'demo_sample',
    createdAt: now,
    updatedAt: now,
  };

  const sources: ResearchSource[] = [
    {
      sourceId: 'demo_src_1',
      projectId,
      userId,
      sourceName: 'Illustrative Industry Brief: India Urban EV Two-Wheeler Adoption',
      sourceURL: 'https://example.org/demo/india-ev-2w-brief',
      sourceType: 'demo_sample',
      publicationDate: '2026-10-15',
      retrievedAt: now,
      contentSummary:
        'DEMO DATA: Illustrative summary noting rising urban commuter demand driven by petrol price sensitivity, daily 20–40 km commute distances, and localized battery assembly.',
      verificationStatus: 'demo_illustrative',
      createdAt: now,
    },
    {
      sourceId: 'demo_src_2',
      projectId,
      userId,
      sourceName: 'Illustrative Competitor Spec Sheet Summary (Ola, Ather, TVS, Bajaj)',
      sourceURL: 'https://example.org/demo/competitor-specs',
      sourceType: 'demo_sample',
      publicationDate: '2026-11-02',
      retrievedAt: now,
      contentSummary:
        'DEMO DATA: Illustrative feature comparison covering range claims, fast-charging network footprint, and service turnaround expectations.',
      verificationStatus: 'demo_illustrative',
      createdAt: now,
    },
    {
      sourceId: 'demo_src_3',
      projectId,
      userId,
      sourceName: 'Illustrative Customer Review Sample CSV (120 Commuter Reviews)',
      sourceType: 'demo_sample',
      publicationDate: '2026-11-12',
      retrievedAt: now,
      contentSummary:
        'DEMO DATA: Sample commuter feedback highlighting strong appreciation for low running cost and smooth acceleration, alongside recurring complaints about service center wait times and real-world range drop in summer traffic.',
      verificationStatus: 'demo_illustrative',
      createdAt: now,
    },
    {
      sourceId: 'demo_src_4',
      projectId,
      userId,
      sourceName: 'Illustrative Quarterly Registration Series (2024 Q1 – 2026 Q3)',
      sourceType: 'demo_sample',
      publicationDate: '2026-11-18',
      retrievedAt: now,
      contentSummary:
        'DEMO DATA: Illustrative quarterly unit volume index used solely to demonstrate Trend Analysis Agent visualization and assumption disclosure.',
      verificationStatus: 'demo_illustrative',
      createdAt: now,
    },
  ];

  const competitors: CompetitorRecord[] = [
    {
      competitorId: 'demo_comp_1',
      projectId,
      userId,
      name: 'Ola Electric (S1 Series)',
      category: 'Mass-Market Performance E-Scooter',
      productInformation:
        'DEMO DATA: Direct-to-consumer digital-first urban scooter lineup emphasizing aggressive range specs and software features.',
      features: ['Touchscreen dashboard', 'Multiple ride modes', 'Large under-seat storage', 'OTA software updates'],
      publishedPricing: 'Illustrative ~INR 1,09,999 – 1,47,999 (Demo)',
      positioning: 'Value-focused high-spec urban commuter',
      strengths: ['Competitive feature-to-price ratio', 'Strong brand awareness'],
      weaknesses: ['Service center backlog complaints in sample reviews'],
      sourceReferences: ['Illustrative Competitor Spec Sheet Summary', 'Illustrative Customer Review Sample CSV'],
      createdAt: now,
    },
    {
      competitorId: 'demo_comp_2',
      projectId,
      userId,
      name: 'Ather Energy (450 / Rizta)',
      category: 'Premium Smart & Family E-Scooter',
      productInformation:
        'DEMO DATA: Engineering-led urban scooter maker known for chassis stability, fast-charging grid, and family ergonomics.',
      features: ['Ather Grid fast charging', 'Navigation display', 'SkidControl traction', 'Water-resistant battery pack'],
      publishedPricing: 'Illustrative ~INR 1,15,000 – 1,55,000 (Demo)',
      positioning: 'Premium reliability & charging ecosystem',
      strengths: ['Build quality perception', 'Dedicated fast-charging network'],
      weaknesses: ['Higher upfront purchase price'],
      sourceReferences: ['Illustrative Competitor Spec Sheet Summary'],
      createdAt: now,
    },
    {
      competitorId: 'demo_comp_3',
      projectId,
      userId,
      name: 'TVS iQube',
      category: 'Mainstream Commuter E-Scooter',
      productInformation:
        'DEMO DATA: Legacy OEM commuter scooter leveraging nationwide dealership and service network.',
      features: ['Dealer-backed servicing', 'Balanced hub motor', 'SmartXonnect app', 'Comfortable pillion seat'],
      publishedPricing: 'Illustrative ~INR 1,07,000 – 1,38,000 (Demo)',
      positioning: 'Trusted legacy OEM reliability for daily families',
      strengths: ['Established service network', 'Predictable riding dynamics'],
      weaknesses: ['Conservative styling compared to newer EV-native brands'],
      sourceReferences: ['Illustrative Competitor Spec Sheet Summary'],
      createdAt: now,
    },
    {
      competitorId: 'demo_comp_4',
      projectId,
      userId,
      name: 'Bajaj Chetak',
      category: 'Retro-Classic Metal Body E-Scooter',
      productInformation:
        'DEMO DATA: Metal-body urban electric scooter blending heritage brand trust with sealed IP67 battery protection.',
      features: ['Steel body panels', 'IP67 water resistance', 'Reverse mode', 'Extensive dealer footprint'],
      publishedPricing: 'Illustrative ~INR 1,12,000 – 1,44,000 (Demo)',
      positioning: 'Durable heritage metal-body urban commuter',
      strengths: ['Strong build durability', 'High trust in Tier 2 cities'],
      weaknesses: ['Heavier curb weight and slightly smaller boot space'],
      sourceReferences: ['Illustrative Competitor Spec Sheet Summary'],
      createdAt: now,
    },
  ];

  const feedback: CustomerFeedback[] = [
    {
      feedbackId: 'demo_fb_1',
      projectId,
      userId,
      reviewText:
        'DEMO REVIEW: My daily 28 km Bangalore commute now costs a fraction of petrol, and home charging overnight is effortless.',
      sentiment: 'positive',
      themes: ['Running cost savings', 'Home charging convenience', 'Urban commute fit'],
      sourceReference: 'Illustrative Customer Review Sample CSV',
      createdAt: now,
    },
    {
      feedbackId: 'demo_fb_2',
      projectId,
      userId,
      reviewText:
        'DEMO REVIEW: Waiting 12 days for a minor brake sensor appointment at the service center is frustrating.',
      sentiment: 'negative',
      themes: ['Service turnaround delay', 'After-sales support'],
      sourceReference: 'Illustrative Customer Review Sample CSV',
      createdAt: now,
    },
    {
      feedbackId: 'demo_fb_3',
      projectId,
      userId,
      reviewText:
        'DEMO REVIEW: Real-world range drops by about 20% when riding two-up in peak summer traffic.',
      sentiment: 'negative',
      themes: ['Real-world range gap', 'Thermal performance'],
      sourceReference: 'Illustrative Customer Review Sample CSV',
      createdAt: now,
    },
    {
      feedbackId: 'demo_fb_4',
      projectId,
      userId,
      reviewText:
        'DEMO REVIEW: Smooth silent pickup in traffic makes riding much less tiring than a geared bike.',
      sentiment: 'positive',
      themes: ['Ride smoothness', 'Torque & traffic agility'],
      sourceReference: 'Illustrative Customer Review Sample CSV',
      createdAt: now,
    },
    {
      feedbackId: 'demo_fb_5',
      projectId,
      userId,
      reviewText:
        'DEMO REVIEW: Useful for short errands, though apartment basement charging rules vary by housing society.',
      sentiment: 'neutral',
      themes: ['Apartment charging access', 'Short-distance utility'],
      sourceReference: 'Illustrative Customer Review Sample CSV',
      createdAt: now,
    },
    {
      feedbackId: 'demo_fb_6',
      projectId,
      userId,
      reviewText:
        'DEMO REVIEW: Transparent warranty terms on battery degradation matter more to me than extra dashboard games.',
      sentiment: 'neutral',
      themes: ['Battery warranty clarity', 'Practical feature preference'],
      sourceReference: 'Illustrative Customer Review Sample CSV',
      createdAt: now,
    },
  ];

  const trends: MarketTrend[] = [
    {
      trendId: 'demo_tr_1',
      projectId,
      userId,
      trendName: 'Tier 2 City Commuter Adoption Growth',
      trendDirection: 'growing',
      observations:
        'DEMO DATA: Illustrative sample series shows rising interest outside metro hubs as fuel savings outweigh higher upfront cost.',
      forecast:
        'Illustrative projection indicates continued steady quarterly expansion if financing rates and local service coverage improve.',
      assumptions:
        'Assumes stable electricity tariffs, continued entry-level EV financing availability, and no abrupt subsidy removal.',
      confidenceExplanation:
        'Moderate illustrative confidence. Real deployments require verified VAHAN registration feeds and regional dealer audits.',
      createdAt: now,
    },
    {
      trendId: 'demo_tr_2',
      projectId,
      userId,
      trendName: 'Service Capacity & Spare Parts Bottleneck',
      trendDirection: 'declining',
      observations:
        'DEMO DATA: Customer satisfaction dips in regions where unit deliveries outpace local technician hiring and spare part inventory.',
      forecast:
        'Brands investing in decentralized micro-service bays are positioned to win repeat referrals.',
      assumptions:
        'Based on recurring service-delay mentions across sample commuter reviews.',
      confidenceExplanation:
        'Qualitative pattern observed in sample dataset; requires brand-specific service SLA tracking.',
      createdAt: now,
    },
  ];

  const marketResearchOutput = {
    marketOverview:
      'DEMO DATA: Urban electric two-wheelers in India address high daily petrol expenditure for 15–40 km city commuters. Growth is shaped by total cost of ownership, battery safety perception, and after-sales service reliability.',
    industrySummary:
      'DEMO DATA: The segment is split between EV-native startups competing on software and charging networks, and established two-wheeler OEMs competing on nationwide service trust.',
    marketCharacteristics: [
      'Price-sensitive middle-class urban commuter core (INR 1.0L–1.5L band)',
      'High sensitivity to real-world range vs. certified IDC range',
      'Strong dependence on home/apartment 5A socket charging access',
    ],
    opportunities: [
      'Guaranteed 48-hour service SLA as a primary differentiator over competitors',
      'Removable or apartment-friendly portable battery charging options',
      'Transparent 5-year battery health warranty and clear financing EMI bundles',
    ],
    challenges: [
      'Upfront price premium relative to 110cc ICE scooters',
      'Housing society resistance to shared basement charging installations',
      'Thermal and dust stress on battery packs in summer monsoon cycles',
    ],
    marketDrivers: [
      'Daily fuel cost savings for 25+ km/day urban riders',
      'Expansion of EV two-wheeler financing in Tier 2 cities',
      'Rising consumer familiarity with electric powertrains',
    ],
    missingInformation: [
      'Live VAHAN state-wise registration figures (not connected in Demo Mode)',
      'Verified current ex-showroom pricing after state-specific EV subsidies',
    ],
    sourceReferences: sources.map((s) => s.sourceName),
    analysisEngine: 'demo_sample' as const,
  };

  const competitorOutput = {
    competitors: competitors.map(({ competitorId: _id, projectId: _pid, userId: _uid, createdAt: _c, ...rest }) => rest),
    competitiveOpportunities: [
      'Win dissatisfied commuters with transparent spare-parts availability and rapid service turnaround.',
      'Target apartment dwellers with portable charger compatibility and society-ready safety certifications.',
    ],
    comparisonSummary:
      'DEMO DATA: EV-native brands lead on tech features and range positioning, while legacy OEMs lead on service network coverage.',
    sourceReferences: ['Illustrative Competitor Spec Sheet Summary'],
    analysisEngine: 'demo_sample' as const,
  };

  const sentimentOutput = {
    distribution: { positive: 52, negative: 28, neutral: 20, totalAnalyzed: 120 },
    positiveThemes: ['Low daily running cost', 'Silent smooth acceleration', 'Convenient overnight home charging'],
    negativeThemes: ['Long service center wait times', 'Summer range drop vs claimed range', 'Software/sensor glitches'],
    neutralThemes: ['Apartment charging policy uncertainty', 'Desire for practical storage over screen gimmicks'],
    painPoints: ['10–14 day wait for replacement parts', 'Unclear real-world range with pillion rider'],
    customerExpectations: ['Honest real-world range rating', 'Fast local servicing', 'Clear battery warranty'],
    evidenceSummary:
      'DEMO DATA: Illustrative breakdown across 120 sample commuter reviews showing strong product economics satisfaction offset by after-sales service friction.',
    feedbackItems: feedback.map(({ feedbackId: _id, projectId: _pid, userId: _uid, createdAt: _c, ...rest }) => rest),
    analysisEngine: 'demo_sample' as const,
  };

  const trendOutput = {
    historicalTrendAnalysis:
      'DEMO DATA: Illustrative quarterly index rises from 100 (2024 Q1) to 184 (2026 Q3), reflecting accelerating urban commuter adoption alongside seasonal festival spikes.',
    trendDirection: 'growing' as const,
    hasSufficientHistoricalData: true,
    historicalSeries: [
      { period: '2024 Q1', actualValue: 100, unit: 'Demand Index' },
      { period: '2024 Q2', actualValue: 112, unit: 'Demand Index' },
      { period: '2024 Q3', actualValue: 125, unit: 'Demand Index' },
      { period: '2024 Q4', actualValue: 141, unit: 'Demand Index' },
      { period: '2025 Q1', actualValue: 148, unit: 'Demand Index' },
      { period: '2025 Q2', actualValue: 159, unit: 'Demand Index' },
      { period: '2025 Q3', actualValue: 171, unit: 'Demand Index' },
      { period: '2025 Q4', actualValue: 184, unit: 'Demand Index' },
      { period: '2026 Q1', forecastValue: 196, unit: 'Demand Index' },
      { period: '2026 Q2', forecastValue: 209, unit: 'Demand Index' },
    ],
    forecastAssumptions: [
      'Illustrative projection extrapolates linear/seasonal growth from the sample 8-quarter index.',
      'Assumes stable battery cell costs and no major regulatory policy shocks.',
    ],
    confidenceExplanation:
      'Illustrative demo projection only. Connect live registration datasets and IBM Granite credentials for real project-specific forecasting.',
    dataLimitations:
      'DEMO DATA: Series values are illustrative sample indices, not audited government VAHAN registration counts.',
    potentialOpportunities: [
      'Tier 2 city dealership partnerships ahead of festive quarter demand',
      'B2B last-mile delivery fleet leasing variants',
    ],
    potentialRisks: [
      'Subsidy reduction compressing entry-level buyer affordability',
      'Service reputation damage if spare parts supply lags sales growth',
    ],
    trends: trends.map(({ trendId: _id, projectId: _pid, userId: _uid, createdAt: _c, ...rest }) => rest),
    analysisEngine: 'demo_sample' as const,
  };

  const reportContent: ReportContent = {
    executiveSummary:
      'DEMO DATA — Illustrative Summary: India’s urban electric scooter market demonstrates strong commuter demand driven by fuel-cost savings, yet customer retention hinges heavily on after-sales service reliability and honest real-world range communication rather than infotainment gimmicks.',
    marketOverview: marketResearchOutput.marketOverview,
    competitorSummary: competitorOutput.comparisonSummary,
    customerSentimentSummary: sentimentOutput.evidenceSummary,
    trendSummary: trendOutput.historicalTrendAnalysis,
    opportunities: marketResearchOutput.opportunities,
    risks: [...marketResearchOutput.challenges, ...trendOutput.potentialRisks],
    recommendations: [
      'Launch with a 48-hour guaranteed service SLA and pre-stocked Tier 1/Tier 2 wear-and-tear parts.',
      'Publish verified real-world city range alongside certified range to build commuter trust.',
      'Offer removable or portable 5A socket charging solutions tailored for Indian apartment complexes.',
    ],
    insights: [
      {
        title: 'Service SLA Beats Screen Gimmicks',
        category: 'customer_need',
        detail: 'Commuters penalize brands for multi-week service delays far more than missing dashboard apps.',
        supportingEvidence: 'Illustrative Customer Review Sample CSV (28% negative sentiment concentrated on servicing).',
      },
      {
        title: 'Apartment Charging Friction',
        category: 'opportunity',
        detail: 'Portable battery or compact 5A wall-plug compatibility unlocks multi-storey housing societies.',
        supportingEvidence: 'Illustrative Industry Brief & Neutral Commuter Reviews.',
      },
      {
        title: 'Legacy OEMs Expanding EV Trust',
        category: 'threat',
        detail: 'Established OEMs are leveraging existing dealer footprints to capture conservative family buyers.',
        supportingEvidence: 'Illustrative Competitor Spec Sheet Summary (TVS iQube, Bajaj Chetak).',
      },
    ],
    conflictingInformation: [
      'Claimed manufacturer range figures frequently exceed commuter-reported summer two-up range by 18–25%.',
    ],
    researchLimitations: [
      'DEMO DATA — Illustrative information, not verified live market data.',
      'Generated as pre-built sample output; not generated by IBM Granite.',
    ],
    sourceReferences: sources.map((s) => `${s.sourceName}${s.sourceURL ? ` (${s.sourceURL})` : ''}`),
    dataMode: 'demo_sample',
    generatedBy: 'demo_sample',
    disclaimer:
      'DEMO DATA — Illustrative information, not verified live market data. Forecasts are directional estimates, not guarantees.',
  };

  const agentResults: AgentResult[] = [
    {
      resultId: 'demo_ar_1',
      projectId,
      userId,
      agentType: 'market_research',
      status: 'completed',
      inputSummary: 'Topic: Urban Commuter Electric Scooters in India (4 illustrative sources)',
      output: marketResearchOutput as unknown as Record<string, unknown>,
      createdAt: now,
      completedAt: now,
    },
    {
      resultId: 'demo_ar_2',
      projectId,
      userId,
      agentType: 'competitor_analysis',
      status: 'completed',
      inputSummary: 'Tracked competitors: Ola Electric, Ather Energy, TVS iQube, Bajaj Chetak',
      output: competitorOutput as unknown as Record<string, unknown>,
      createdAt: now,
      completedAt: now,
    },
    {
      resultId: 'demo_ar_3',
      projectId,
      userId,
      agentType: 'customer_sentiment',
      status: 'completed',
      inputSummary: 'Analyzed 120 illustrative commuter reviews',
      output: sentimentOutput as unknown as Record<string, unknown>,
      createdAt: now,
      completedAt: now,
    },
    {
      resultId: 'demo_ar_4',
      projectId,
      userId,
      agentType: 'trend_analysis',
      status: 'completed',
      inputSummary: 'Evaluated 8-quarter illustrative demand index & sentiment patterns',
      output: trendOutput as unknown as Record<string, unknown>,
      createdAt: now,
      completedAt: now,
    },
    {
      resultId: 'demo_ar_5',
      projectId,
      userId,
      agentType: 'report_generator',
      status: 'completed',
      inputSummary: 'Synthesized outputs from Agents 1–4 with conflict & limitation checks',
      output: reportContent as unknown as Record<string, unknown>,
      createdAt: now,
      completedAt: now,
    },
  ];

  const reports: ResearchReport[] = [
    {
      reportId: 'demo_rep_1',
      projectId,
      userId,
      reportTitle: 'Electric Scooter Market Research — India (Demo Report)',
      reportContent,
      createdAt: now,
    },
  ];

  const alerts: MarketAlert[] = [
    {
      alertId: 'demo_alert_1',
      userId,
      projectId,
      title: 'High Service-Delay Complaint Cluster Detected (Demo)',
      description:
        'DEMO DATA: 28% negative sentiment in the illustrative review sample cites service turnaround delays and parts availability.',
      severity: 'high',
      readStatus: false,
      createdAt: now,
    },
    {
      alertId: 'demo_alert_2',
      userId,
      projectId,
      title: 'Tier 2 Commuter Demand Trajectory Rising (Demo)',
      description:
        'DEMO DATA: Illustrative quarterly demand index rose from 100 to 184 across 8 quarters, indicating strong non-metro interest.',
      severity: 'medium',
      readStatus: false,
      createdAt: now,
    },
  ];

  return {
    project,
    sources,
    agentResults,
    competitors,
    feedback,
    trends,
    reports,
    alerts,
  };
}
