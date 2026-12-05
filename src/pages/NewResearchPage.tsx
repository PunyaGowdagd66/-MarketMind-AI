import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  Upload,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createProjectApi, runResearchApi, uploadSourceFile } from '../services/apiClient';
import { saveResearchBundleToFirestore } from '../services/firestoreService';
import type { ResearchBundle, SystemStatusResponse, UploadedSourcePayload } from '../types/marketmind';

interface NewResearchPageProps {
  systemStatus: SystemStatusResponse | null;
  onResearchCompleted: (bundle: ResearchBundle) => void;
  onRequireAuthForLiveSave: () => void;
}

const AGENT_PIPELINE_LABELS = [
  { id: 'market_research', label: 'Agent 1: Market Research Agent', desc: 'Collects sources and summarizes industry opportunities & challenges' },
  { id: 'competitor_analysis', label: 'Agent 2: Competitor Analysis Agent', desc: 'Compares competitors, positioning, features, and published pricing' },
  { id: 'customer_sentiment', label: 'Agent 3: Customer Sentiment Agent', desc: 'Classifies reviews and extracts customer pain points & themes' },
  { id: 'trend_analysis', label: 'Agent 4: Trend Analysis Agent', desc: 'Evaluates historical data and transparent forecast assumptions' },
  { id: 'report_generator', label: 'Agent 5: Report Generator Agent', desc: 'Deduplicates findings, checks conflicts, and builds executive report' },
];

export function NewResearchPage({
  systemStatus,
  onResearchCompleted,
  onRequireAuthForLiveSave,
}: NewResearchPageProps) {
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [product, setProduct] = useState('');
  const [industry, setIndustry] = useState('');
  const [country, setCountry] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [objective, setObjective] = useState('');
  const [competitorNames, setCompetitorNames] = useState('');
  const [instructions, setInstructions] = useState('');

  const [uploadedSources, setUploadedSources] = useState<UploadedSourcePayload[]>([]);
  const [imageNote, setImageNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [collectLiveRss, setCollectLiveRss] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);

  const [running, setRunning] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState<number>(-1);
  const [formError, setFormError] = useState<string | null>(null);
  const [completedBundle, setCompletedBundle] = useState<ResearchBundle | null>(null);

  const loadSamplePrompt = () => {
    setTitle('Electric Scooter Market Research — India');
    setProduct('Urban commuter electric scooters');
    setIndustry('Electric mobility');
    setCountry('India');
    setTargetAudience('Urban commuters (ages 22-42)');
    setObjective(
      'Understand market opportunities, competitors, customer feedback, and future trends for launching an urban electric scooter brand in India.'
    );
    setCompetitorNames('Ola Electric, Ather Energy, TVS iQube, Bajaj Chetak');
    setInstructions('Focus on battery range, charging convenience, service turnaround, and total cost of ownership.');
    setFormError(null);
  };

  const handleVoiceDictation = () => {
    setVoiceMessage(null);
    const SpeechRecognitionApi =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;

    if (!SpeechRecognitionApi) {
      setVoiceMessage(
        'Browser speech recognition is not supported here. Please type your research objective in the text field below.'
      );
      return;
    }

    const recognition = new SpeechRecognitionApi();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setObjective((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
      setIsListening(false);
    };
    recognition.onerror = () => {
      setVoiceMessage('Voice capture could not be completed. Use the text box directly.');
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (!user) {
      setUploadError('Sign in with your account to upload and process files on the server.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const parsed = await uploadSourceFile(file, imageNote);
      setUploadedSources((prev) => [...prev, parsed]);
      setImageNote('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      title.trim().length < 2 ||
      product.trim().length < 2 ||
      industry.trim().length < 2 ||
      country.trim().length < 2 ||
      targetAudience.trim().length < 2 ||
      objective.trim().length < 5
    ) {
      setFormError(
        'Please complete all required fields: Title, Product, Industry, Country, Target Segment, and Research Objective.'
      );
      return;
    }

    if (!user) {
      onRequireAuthForLiveSave();
      return;
    }

    setRunning(true);
    setCompletedBundle(null);
    setActiveStageIdx(0);

    // Advance UI stage progress smoothly while server orchestrator executes agents sequentially
    const stageTimer = window.setInterval(() => {
      setActiveStageIdx((prev) => (prev < 4 ? prev + 1 : prev));
    }, 1100);

    try {
      const created = await createProjectApi({
        title: title.trim(),
        product: product.trim(),
        industry: industry.trim(),
        country: country.trim(),
        targetAudience: targetAudience.trim(),
        objective: objective.trim(),
        competitorNames: competitorNames.trim() || undefined,
        instructions: instructions.trim() || undefined,
      });

      const bundle = await runResearchApi(created.projectId, {
        project: created,
        uploadedSources,
        collectLiveRss,
        allowDeterministicFallback: true,
      });

      window.clearInterval(stageTimer);
      setActiveStageIdx(5);
      setCompletedBundle(bundle);

      if (user.emailVerified) {
        await saveResearchBundleToFirestore(bundle, { isNew: true });
      }

      onResearchCompleted(bundle);
    } catch (err) {
      window.clearInterval(stageTimer);
      setFormError(err instanceof Error ? err.message : 'Failed to execute research workflow.');
      setActiveStageIdx(-1);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            New Market Research Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Submit a market research brief and optional supporting documents to run the five-agent research pipeline.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSamplePrompt}
          className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 self-start"
        >
          Load Sample E-Scooter Prompt
        </button>
      </div>

      {!systemStatus?.ibmGranite.configured ? (
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70 text-xs sm:text-sm text-blue-900 dark:text-blue-200 space-y-1">
          <p className="font-semibold">
            IBM watsonx.ai (IBM Granite) is Not Connected — server credentials are not configured yet
          </p>
          <p className="text-blue-800/90 dark:text-blue-300/90">
            Live research runs fetch public RSS feeds, parse your uploaded PDF/CSV files, and use transparent local deterministic extraction (labeled as non-Granite) until{' '}
            <code className="font-mono">WATSONX_API_KEY</code>, <code className="font-mono">WATSONX_PROJECT_ID</code>, <code className="font-mono">WATSONX_URL</code>, and <code className="font-mono">WATSONX_MODEL_ID</code> are set on the server and tested in Settings.
          </p>
        </div>
      ) : !systemStatus.ibmGranite.connectionVerified ? (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1">
          <p className="font-semibold">
            IBM Granite credentials are present on the server, but not tested yet
          </p>
          <p className="text-amber-800/90 dark:text-amber-300/90">
            Open Settings and click <strong>Test IBM Granite Connection</strong> to confirm live server connectivity before relying on Granite inference.
          </p>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/70 text-xs text-teal-900 dark:text-teal-200">
          <strong>IBM watsonx.ai (IBM Granite) Connected &amp; Verified:</strong> Server-side Granite inference is tested and active for live runs.
        </div>
      )}

      {user && !user.emailVerified && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200">
          Your email address is not verified yet. Please verify your email before saving new research projects to Cloud Firestore (Google Sign-In accounts are verified automatically).
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
        >
          {formError && (
            <div role="alert" className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="res-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                1. Research Title *
              </label>
              <input
                id="res-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Electric Scooter Market Research"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="res-product" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                2. Product or Business Idea *
              </label>
              <input
                id="res-product"
                type="text"
                required
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                placeholder="e.g., Electric scooters"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="res-industry" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                3. Industry *
              </label>
              <input
                id="res-industry"
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., Electric mobility"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="res-country" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                4. Target Country *
              </label>
              <input
                id="res-country"
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g., India"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="res-audience" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                5. Target Market / Customer Segment *
              </label>
              <input
                id="res-audience"
                type="text"
                required
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Urban commuters"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="res-objective" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                6. Research Objective *
              </label>
              <button
                type="button"
                onClick={handleVoiceDictation}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {isListening ? 'Listening...' : 'Dictate via Voice'}
              </button>
            </div>
            <textarea
              id="res-objective"
              required
              rows={3}
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Understand market opportunities, competitors, customer feedback, and future trends."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {voiceMessage && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{voiceMessage}</p>
            )}
          </div>

          <div>
            <label htmlFor="res-competitors" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              7. Competitor Names (optional, comma-separated)
            </label>
            <input
              id="res-competitors"
              type="text"
              value={competitorNames}
              onChange={(e) => setCompetitorNames(e.target.value)}
              placeholder="e.g., Ola Electric, Ather Energy, TVS iQube"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="res-instructions" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              8. Additional Research Instructions (optional)
            </label>
            <textarea
              id="res-instructions"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Specific focus areas, regulatory constraints, or customer segments to emphasize."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* 9. Multimodal Upload */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              9. Uploaded Supporting Documents (optional — PDF, CSV, TXT, or Chart Image, max 10 MB)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>{uploading ? 'Extracting document...' : 'Upload PDF / CSV / Image'}</span>
                <input
                  type="file"
                  accept=".pdf,.csv,.txt,.png,.jpg,.jpeg,.webp"
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>

              <input
                type="text"
                value={imageNote}
                onChange={(e) => setImageNote(e.target.value)}
                placeholder="Optional note/caption for uploaded chart image"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            {uploadError && (
              <p className="text-xs text-red-600 dark:text-red-400">{uploadError}</p>
            )}

            {uploadedSources.length > 0 && (
              <ul className="space-y-1.5 text-xs">
                {uploadedSources.map((src, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                  >
                    <span className="inline-flex items-center gap-2 truncate text-slate-700 dark:text-slate-200">
                      <FileText className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                      {src.sourceName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadedSources((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-red-600 text-xs"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
              <input
                type="checkbox"
                checked={collectLiveRss}
                onChange={(e) => setCollectLiveRss(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Collect public news RSS feeds for this topic during orchestration</span>
            </label>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={running}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {running ? 'Running 5 Research Agents...' : 'Start AI Market Research'}
            </button>

            {!user && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Sign in with Google or Email to persist and run live projects.
              </span>
            )}
          </div>
        </form>

        {/* Agent Orchestration Progress Sidebar */}
        <aside className="lg:col-span-4 space-y-4 self-start">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Agent Execution Pipeline
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Each stage runs sequentially with structured JSON handoffs and independent error tracking.
            </p>

            <ol className="space-y-3 pt-1">
              {AGENT_PIPELINE_LABELS.map((stage, idx) => {
                const result = completedBundle?.agentResults.find((a) => a.agentType === stage.id);
                const isDone = result?.status === 'completed' || (!running && activeStageIdx === 5);
                const isFailed = result?.status === 'failed';
                const isActive = running && activeStageIdx === idx;

                return (
                  <li
                    key={stage.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {stage.label}
                      </span>
                      {isActive && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />}
                      {isDone && !isFailed && <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
                      {isFailed && <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{stage.desc}</p>
                    {isFailed && result?.errorMessage && (
                      <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 pt-1">
                        <RefreshCw className="w-3 h-3" /> {result.errorMessage}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Guide: How to Submit &amp; Read Opportunities
              </h2>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-4">
              <li>
                <strong>Your inputs shape the sources:</strong> Product, Industry, and Country drive live RSS collection and focus uploaded PDF/CSV extraction.
              </li>
              <li>
                <strong>How opportunities are found:</strong> Agent 1 extracts unmet demand drivers from industry sources, Agent 2 highlights gaps in competitor offerings, and Agent 3 maps recurring customer complaints into product opportunities.
              </li>
              <li>
                <strong>Where to inspect evidence:</strong> Review <strong>Key Opportunities</strong> under Market Research and <strong>Strategic Synthesis</strong> under AI Insights, then verify every link in Data Sources.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
