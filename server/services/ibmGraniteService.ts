import { logServerEvent } from '../utils/validation';

interface TokenCache {
  accessToken: string;
  expiresAtMs: number;
}

export class GraniteNotConfiguredError extends Error {
  public readonly missingVars: string[];

  constructor(missingVars: string[]) {
    super(`IBM watsonx.ai is not configured. Missing environment variables: ${missingVars.join(', ')}`);
    this.name = 'GraniteNotConfiguredError';
    this.missingVars = missingVars;
  }
}

export interface GraniteConfigStatus {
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
}

export interface GraniteGenerateOptions {
  prompt: string;
  maxNewTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export class IBMGraniteService {
  private tokenCache: TokenCache | null = null;
  private tested = false;
  private connectionVerified = false;
  private lastTestedAt: string | null = null;
  private lastTestMessage: string | null = null;

  public getConfigurationStatus(): GraniteConfigStatus {
    const apiKey = process.env.WATSONX_API_KEY?.trim() || '';
    const projectId = process.env.WATSONX_PROJECT_ID?.trim() || '';
    const url = process.env.WATSONX_URL?.trim() || '';
    const modelId = process.env.WATSONX_MODEL_ID?.trim() || '';
    const apiVersion = process.env.WATSONX_API_VERSION?.trim() || '2024-05-31';

    const missingVars: string[] = [];
    if (!apiKey) missingVars.push('WATSONX_API_KEY');
    if (!projectId) missingVars.push('WATSONX_PROJECT_ID');
    if (!url) missingVars.push('WATSONX_URL');
    if (!modelId) missingVars.push('WATSONX_MODEL_ID');

    const configured = missingVars.length === 0;
    if (!configured) {
      this.connectionVerified = false;
    }

    return {
      configured,
      tested: this.tested && configured,
      connectionVerified: configured && this.connectionVerified,
      lastTestedAt: configured ? this.lastTestedAt : null,
      lastTestMessage: configured ? this.lastTestMessage : null,
      modelId: modelId || 'Not configured',
      urlConfigured: Boolean(url),
      projectIdConfigured: Boolean(projectId),
      apiVersion,
      missingVars,
    };
  }

  public isConfigured(): boolean {
    return this.getConfigurationStatus().configured;
  }

  public async testConnection(): Promise<GraniteConfigStatus> {
    if (!this.isConfigured()) {
      this.tested = true;
      this.connectionVerified = false;
      this.lastTestedAt = new Date().toISOString();
      this.lastTestMessage = 'IBM Granite credentials are not configured on the server.';
      return this.getConfigurationStatus();
    }

    try {
      await this.generateText({
        prompt: 'Respond with OK.',
        maxNewTokens: 12,
        temperature: 0,
        timeoutMs: 15_000,
      });
      this.tested = true;
      this.connectionVerified = true;
      this.lastTestedAt = new Date().toISOString();
      this.lastTestMessage = 'Connection verified via live server-side IBM watsonx.ai test call.';
    } catch (error) {
      this.tested = true;
      this.connectionVerified = false;
      this.lastTestedAt = new Date().toISOString();
      this.lastTestMessage =
        error instanceof Error
          ? `Connection test failed: ${error.message.slice(0, 140)}`
          : 'Connection test failed.';
      logServerEvent('warn', 'ibm_granite_test_failed', { reason: this.lastTestMessage });
    }
    return this.getConfigurationStatus();
  }

  private async getIamAccessToken(apiKey: string, timeoutMs: number): Promise<string> {
    const now = Date.now();
    if (this.tokenCache && this.tokenCache.expiresAtMs - 60_000 > now) {
      return this.tokenCache.accessToken;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const body = new URLSearchParams({
        grant_type: 'urn:ibm:params:oauth:grant-type:apikey',
        apikey: apiKey,
      });

      const response = await fetch('https://iam.cloud.ibm.com/identity/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: body.toString(),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`IBM IAM token request failed with HTTP ${response.status}`);
      }

      const data = (await response.json()) as { access_token?: string; expires_in?: number };
      if (!data.access_token) {
        throw new Error('IBM IAM response did not include an access_token');
      }

      const expiresInSec = typeof data.expires_in === 'number' ? data.expires_in : 3600;
      this.tokenCache = {
        accessToken: data.access_token,
        expiresAtMs: now + expiresInSec * 1000,
      };
      logServerEvent('info', 'ibm_iam_token_acquired', { expiresInSec });
      return data.access_token;
    } finally {
      clearTimeout(timer);
    }
  }

  public async generateText(options: GraniteGenerateOptions): Promise<string> {
    const status = this.getConfigurationStatus();
    if (!status.configured) {
      throw new GraniteNotConfiguredError(status.missingVars);
    }

    const apiKey = process.env.WATSONX_API_KEY!.trim();
    const projectId = process.env.WATSONX_PROJECT_ID!.trim();
    const baseUrl = process.env.WATSONX_URL!.trim().replace(/\/+$/, '');
    const modelId = process.env.WATSONX_MODEL_ID!.trim();
    const apiVersion = status.apiVersion;
    const timeoutMs = options.timeoutMs ?? 45_000;

    const accessToken = await this.getIamAccessToken(apiKey, Math.min(timeoutMs, 15_000));
    const endpoint = `${baseUrl}/ml/v1/text/generation?version=${encodeURIComponent(apiVersion)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          model_id: modelId,
          project_id: projectId,
          input: options.prompt,
          parameters: {
            decoding_method: 'greedy',
            max_new_tokens: options.maxNewTokens ?? 1800,
            min_new_tokens: 10,
            temperature: options.temperature ?? 0.2,
            repetition_penalty: 1.05,
          },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`watsonx.ai inference error HTTP ${response.status}: ${errText.slice(0, 200)}`);
      }

      const payload = (await response.json()) as {
        results?: Array<{ generated_text?: string }>;
      };
      const text = payload.results?.[0]?.generated_text;
      if (!text || typeof text !== 'string') {
        throw new Error('watsonx.ai returned an empty generated_text payload');
      }

      logServerEvent('info', 'ibm_granite_inference_success', {
        modelId,
        outputChars: text.length,
      });
      return text;
    } finally {
      clearTimeout(timer);
    }
  }

  public async generateJson<T>(
    options: GraniteGenerateOptions,
    validator: (parsed: unknown) => parsed is T
  ): Promise<T> {
    const raw = await this.generateText(options);
    const parsed = parseJsonFromModelOutput(raw);
    if (!validator(parsed)) {
      throw new Error('IBM Granite returned JSON that failed schema validation');
    }
    return parsed;
  }
}

export function parseJsonFromModelOutput(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = candidate.slice(firstBrace, lastBrace + 1);
      return JSON.parse(sliced);
    }
    throw new Error('Could not parse valid JSON object from model output');
  }
}

export const ibmGraniteService = new IBMGraniteService();
