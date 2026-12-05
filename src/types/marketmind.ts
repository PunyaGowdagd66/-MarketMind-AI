export type AgentType =
  | 'market_research'
  | 'competitor_analysis'
  | 'customer_sentiment'
  | 'trend_analysis'
  | 'report_generator';

export type AgentStatus = 'pending' | 'running' | 'completed' | 'failed';
export type ProjectStatus = 'draft' | 'running' | 'completed' | 'failed';
export type DataMode = 'live_granite' | 'demo_sample';
export type SentimentLabel = 'positive' | 'negative' | 'neutral';
export type TrendDirection = 'growing' | 'stable' | 'declining' | 'uncertain';
export type AlertSeverity = 'high' | 'medium' | 'low';

export type SourceType =
  | 'rss'
  | 'news_api'
  | 'industry_report'
  | 'pdf_upload'
  | 'csv_upload'
  | 'customer_review'
  | 'social_api'
  | 'url_fetch'
  | 'image_upload'
  | 'demo_sample';

export type VerificationStatus =
  | 'verified'
  | 'user_provided'
  | 'demo_illustrative'
  | 'unavailable';

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  photoURL?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchProject {
  projectId: string;
  userId: string;
  title: string;
  product: string;
  industry: string;
  country: string;
  targetAudience: string;
  objective: string;
  competitorNames?: string;
  instructions?: string;
  status: ProjectStatus;
  dataMode: DataMode;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchSource {
  sourceId: string;
  projectId: string;
  userId: string;
  sourceName: string;
  sourceURL?: string;
  sourceType: SourceType;
  publicationDate?: string;
  retrievedAt: string;
  contentSummary: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
}

export interface MarketResearchOutput {
  marketOverview: string;
  industrySummary: string;
  marketCharacteristics: string[];
  opportunities: string[];
  challenges: string[];
  marketDrivers: string[];
  missingInformation: string[];
  sourceReferences: string[];
  analysisEngine: 'ibm_granite' | 'deterministic_local' | 'demo_sample';
}

export interface CompetitorRecord {
  competitorId: string;
  projectId: string;
  userId: string;
  name: string;
  category?: string;
  productInformation: string;
  features: string[];
  publishedPricing: string;
  positioning?: string;
  strengths?: string[];
  weaknesses?: string[];
  sourceReferences: string[];
  createdAt: string;
}

export interface CompetitorAnalysisOutput {
  competitors: Omit<CompetitorRecord, 'competitorId' | 'projectId' | 'userId' | 'createdAt'>[];
  competitiveOpportunities: string[];
  comparisonSummary: string;
  sourceReferences: string[];
  analysisEngine: 'ibm_granite' | 'deterministic_local' | 'demo_sample';
}

export interface CustomerFeedback {
  feedbackId: string;
  projectId: string;
  userId: string;
  reviewText: string;
  sentiment: SentimentLabel;
  themes: string[];
  sourceReference: string;
  createdAt: string;
}

export interface CustomerSentimentOutput {
  distribution: {
    positive: number;
    negative: number;
    neutral: number;
    totalAnalyzed: number;
  };
  positiveThemes: string[];
  negativeThemes: string[];
  neutralThemes: string[];
  painPoints: string[];
  customerExpectations: string[];
  evidenceSummary: string;
  feedbackItems: Omit<CustomerFeedback, 'feedbackId' | 'projectId' | 'userId' | 'createdAt'>[];
  analysisEngine: 'ibm_granite' | 'deterministic_local' | 'demo_sample';
}

export interface TrendPoint {
  period: string;
  actualValue?: number;
  forecastValue?: number;
  unit?: string;
}

export interface MarketTrend {
  trendId: string;
  projectId: string;
  userId: string;
  trendName: string;
  trendDirection: TrendDirection;
  observations: string;
  forecast: string;
  assumptions: string;
  confidenceExplanation: string;
  createdAt: string;
}

export interface TrendAnalysisOutput {
  historicalTrendAnalysis: string;
  trendDirection: TrendDirection;
  hasSufficientHistoricalData: boolean;
  historicalSeries: TrendPoint[];
  forecastAssumptions: string[];
  confidenceExplanation: string;
  dataLimitations: string;
  potentialOpportunities: string[];
  potentialRisks: string[];
  trends: Omit<MarketTrend, 'trendId' | 'projectId' | 'userId' | 'createdAt'>[];
  analysisEngine: 'ibm_granite' | 'deterministic_local' | 'demo_sample';
}

export interface AIInsightItem {
  title: string;
  category: 'discovery' | 'opportunity' | 'threat' | 'customer_need' | 'recommendation';
  detail: string;
  supportingEvidence: string;
}

export interface ReportContent {
  executiveSummary: string;
  marketOverview: string;
  competitorSummary: string;
  customerSentimentSummary: string;
  trendSummary: string;
  opportunities: string[];
  risks: string[];
  recommendations: string[];
  insights: AIInsightItem[];
  conflictingInformation: string[];
  researchLimitations: string[];
  sourceReferences: string[];
  dataMode: DataMode;
  generatedBy: 'ibm_granite' | 'deterministic_local' | 'demo_sample';
  disclaimer: string;
}

export interface AgentResult {
  resultId: string;
  projectId: string;
  userId: string;
  agentType: AgentType;
  status: AgentStatus;
  inputSummary: string;
  output: Record<string, unknown>;
  errorMessage?: string;
  createdAt: string;
  completedAt?: string;
}

export interface ResearchReport {
  reportId: string;
  projectId: string;
  userId: string;
  reportTitle: string;
  reportContent: ReportContent;
  fileURL?: string;
  createdAt: string;
}

export interface MarketAlert {
  alertId: string;
  userId: string;
  projectId: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  readStatus: boolean;
  createdAt: string;
}

export interface ResearchBundle {
  project: ResearchProject;
  sources: ResearchSource[];
  agentResults: AgentResult[];
  competitors: CompetitorRecord[];
  feedback: CustomerFeedback[];
  trends: MarketTrend[];
  reports: ResearchReport[];
  alerts: MarketAlert[];
}

export interface SystemStatusResponse {
  status: 'ok';
  timestamp: string;
  ibmGranite: {
    configured: boolean;
    tested: boolean;
    connectionVerified: boolean;
    lastTestedAt: string | null;
    lastTestMessage: string | null;
    modelId: string;
    urlConfigured: boolean;
    projectIdConfigured: boolean;
    apiVersion: string;
    missingVars: string[];
  };
  newsApiConfigured: boolean;
  firebaseConfigured: boolean;
}

export interface UploadedSourcePayload {
  sourceName: string;
  sourceType: SourceType;
  contentSummary: string;
  extractedReviews?: string[];
  extractedSeries?: TrendPoint[];
  sourceURL?: string;
  publicationDate?: string;
  verificationStatus: VerificationStatus;
}
