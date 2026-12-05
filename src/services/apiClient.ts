import type {
  ResearchBundle,
  ResearchProject,
  ResearchSource,
  SystemStatusResponse,
  UploadedSourcePayload,
} from '../types/marketmind';
import { auth } from './firebase';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Request failed with status ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function fetchSystemStatus(): Promise<SystemStatusResponse> {
  return apiJson<SystemStatusResponse>('/api/status');
}

export async function testGraniteConnectionApi(): Promise<SystemStatusResponse['ibmGranite']> {
  const data = await apiJson<{ ibmGranite: SystemStatusResponse['ibmGranite'] }>('/api/status/test-granite', {
    method: 'POST',
  });
  return data.ibmGranite;
}

export async function fetchDemoBundle(): Promise<ResearchBundle> {
  return apiJson<ResearchBundle>('/api/demo/bundle');
}

export async function uploadSourceFile(file: File, notes?: string): Promise<UploadedSourcePayload> {
  const authHeaders = await getAuthHeaders();
  const formData = new FormData();
  formData.append('file', file);
  if (notes) formData.append('notes', notes);

  const res = await fetch('/api/sources/upload', {
    method: 'POST',
    headers: authHeaders,
    body: formData,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Upload failed with status ${res.status}`);
  }
  const data = (await res.json()) as { source: UploadedSourcePayload };
  return data.source;
}

export async function createProjectApi(payload: {
  title: string;
  product: string;
  industry: string;
  country: string;
  targetAudience: string;
  objective: string;
  competitorNames?: string;
  instructions?: string;
}): Promise<ResearchProject> {
  return apiJson<ResearchProject>('/api/research', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function runResearchApi(
  projectId: string,
  payload: {
    project: ResearchProject;
    uploadedSources: UploadedSourcePayload[];
    collectLiveRss: boolean;
    allowDeterministicFallback: boolean;
  }
): Promise<ResearchBundle> {
  return apiJson<ResearchBundle>(`/api/research/${encodeURIComponent(projectId)}/run`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function retryResearchApi(projectId: string, bundle?: ResearchBundle): Promise<ResearchBundle> {
  return apiJson<ResearchBundle>(`/api/research/${encodeURIComponent(projectId)}/retry`, {
    method: 'POST',
    body: JSON.stringify({ allowDeterministicFallback: true, ...(bundle ? { bundle } : {}) }),
  });
}

export async function addUrlOrRssSourceApi(
  projectId: string,
  payload: { mode: 'url' | 'rss' | 'manual'; url?: string; sourceName?: string; contentSummary?: string }
): Promise<ResearchSource | { sources: ResearchSource[] }> {
  return apiJson(`/api/research/${encodeURIComponent(projectId)}/sources`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function downloadReportExport(bundle: ResearchBundle, format: 'pdf' | 'csv'): Promise<void> {
  const isDemo = bundle.project.dataMode === 'demo_sample' && !auth.currentUser;
  const slug = bundle.project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'marketmind-report';

  let res: Response;
  if (isDemo || bundle.project.projectId === 'demo_escooter_india_2026') {
    res = await fetch(`/api/demo/export?format=${format}`);
  } else {
    const authHeaders = await getAuthHeaders();
    res = await fetch('/api/reports/export', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({ bundle, format }),
    });
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Failed to export report.');
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `${slug}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
