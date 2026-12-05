import type {
  MarketAlert,
  ResearchBundle,
  ResearchProject,
  ResearchReport,
  ResearchSource,
} from '../../src/types/marketmind';
import { createDemoElectricScooterBundle } from '../services/demoDataService';

class ProjectStore {
  private bundles = new Map<string, ResearchBundle>();

  constructor() {
    const demo = createDemoElectricScooterBundle('demo_user');
    this.bundles.set(demo.project.projectId, demo);
  }

  public getDemoBundle(): ResearchBundle {
    return createDemoElectricScooterBundle('demo_user');
  }

  public listProjectsForUser(userId: string): ResearchProject[] {
    const items: ResearchProject[] = [];
    for (const bundle of this.bundles.values()) {
      if (bundle.project.userId === userId) {
        items.push(bundle.project);
      }
    }
    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  public getBundleForUser(projectId: string, userId: string): ResearchBundle | null {
    const bundle = this.bundles.get(projectId);
    if (!bundle) return null;
    if (bundle.project.userId !== userId) return null;
    return bundle;
  }

  public saveBundle(bundle: ResearchBundle): void {
    this.bundles.set(bundle.project.projectId, bundle);
  }

  public upsertProject(project: ResearchProject): ResearchBundle {
    const existing = this.bundles.get(project.projectId);
    if (existing) {
      const updated = { ...existing, project };
      this.bundles.set(project.projectId, updated);
      return updated;
    }
    const created: ResearchBundle = {
      project,
      sources: [],
      agentResults: [],
      competitors: [],
      feedback: [],
      trends: [],
      reports: [],
      alerts: [],
    };
    this.bundles.set(project.projectId, created);
    return created;
  }

  public deleteProject(projectId: string, userId: string): boolean {
    const existing = this.bundles.get(projectId);
    if (!existing || existing.project.userId !== userId) return false;
    return this.bundles.delete(projectId);
  }

  public addSource(projectId: string, userId: string, source: ResearchSource): boolean {
    const bundle = this.getBundleForUser(projectId, userId);
    if (!bundle) return false;
    bundle.sources = [source, ...bundle.sources];
    return true;
  }

  public findReportForUser(reportId: string, userId: string): { bundle: ResearchBundle; report: ResearchReport } | null {
    for (const bundle of this.bundles.values()) {
      if (bundle.project.userId !== userId && bundle.project.dataMode !== 'demo_sample') continue;
      const report = bundle.reports.find((r) => r.reportId === reportId);
      if (report) {
        if (bundle.project.dataMode === 'demo_sample' || bundle.project.userId === userId) {
          return { bundle, report };
        }
      }
    }
    return null;
  }

  public listAlertsForUser(userId: string): MarketAlert[] {
    const list: MarketAlert[] = [];
    for (const bundle of this.bundles.values()) {
      if (bundle.project.userId === userId) {
        list.push(...bundle.alerts);
      }
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public markAlertRead(alertId: string, userId: string): MarketAlert | null {
    for (const bundle of this.bundles.values()) {
      if (bundle.project.userId !== userId) continue;
      const alert = bundle.alerts.find((a) => a.alertId === alertId);
      if (alert) {
        alert.readStatus = true;
        return alert;
      }
    }
    return null;
  }
}

export const projectStore = new ProjectStore();
