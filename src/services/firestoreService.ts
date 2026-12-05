import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  AgentResult,
  CompetitorRecord,
  CustomerFeedback,
  MarketAlert,
  MarketTrend,
  ResearchBundle,
  ResearchProject,
  ResearchReport,
  ResearchSource,
  UserProfile,
} from '../types/marketmind';
import { clampNonEmpty, sanitizeFirestoreValue, VALID_SOURCE_TYPES } from '../utils/firestoreSanitize';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function syncUserProfileToFirestore(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        userId: user.uid,
        name: clampNonEmpty(user.displayName || user.email.split('@')[0], 'Researcher', 120),
        email: user.email.slice(0, 254),
        ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 1000) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: clampNonEmpty(user.displayName || snap.data().name, 'Researcher', 120),
        ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 1000) } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileName(uid: string, name: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, {
      name: clampNonEmpty(name, 'Researcher', 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      userId: d.userId,
      name: d.name,
      email: d.email,
      photoURL: d.photoURL,
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listUserProjectsFromFirestore(uid: string): Promise<ResearchProject[]> {
  const path = 'researchProjects';
  try {
    const q = query(collection(db, path), where('userId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          projectId: d.projectId,
          userId: d.userId,
          title: d.title,
          product: d.product,
          industry: d.industry,
          country: d.country,
          targetAudience: d.targetAudience,
          objective: d.objective,
          competitorNames: d.competitorNames,
          instructions: d.instructions,
          status: d.status,
          dataMode: d.dataMode,
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        } as ResearchProject;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSourcesToFirestore(projectId: string, sources: ResearchSource[]): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid || !auth.currentUser?.emailVerified) return;

  for (const s of sources.slice(0, 30)) {
    const sPath = `researchSources/${s.sourceId}`;
    const safeSourceType = VALID_SOURCE_TYPES.has(s.sourceType) ? s.sourceType : 'industry_report';
    try {
      await setDoc(doc(db, 'researchSources', s.sourceId), {
        sourceId: s.sourceId,
        projectId,
        userId: currentUid,
        sourceName: clampNonEmpty(s.sourceName, 'Research Source', 200),
        ...(s.sourceURL ? { sourceURL: s.sourceURL.slice(0, 1000) } : {}),
        sourceType: safeSourceType,
        ...(s.publicationDate ? { publicationDate: s.publicationDate.slice(0, 64) } : {}),
        retrievedAt: clampNonEmpty(s.retrievedAt, new Date().toISOString(), 64),
        contentSummary: clampNonEmpty(s.contentSummary, 'No summary extracted.', 8000),
        verificationStatus: s.verificationStatus || 'user_provided',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, sPath);
    }
  }
}

export async function saveResearchBundleToFirestore(
  bundle: ResearchBundle,
  options?: { isNew?: boolean }
): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid || !auth.currentUser?.emailVerified) return;

  const p = bundle.project;
  const projectPath = `researchProjects/${p.projectId}`;
  const isNew = Boolean(options?.isNew);

  const projectCreatePayload = {
    projectId: p.projectId,
    userId: currentUid,
    title: clampNonEmpty(p.title, 'Untitled Research', 180),
    product: clampNonEmpty(p.product, 'Product', 200),
    industry: clampNonEmpty(p.industry, 'Industry', 140),
    country: clampNonEmpty(p.country, 'Global', 120),
    targetAudience: clampNonEmpty(p.targetAudience, 'Target Segment', 200),
    objective: clampNonEmpty(p.objective, 'Market research objective', 2000),
    ...(p.competitorNames?.trim() ? { competitorNames: p.competitorNames.trim().slice(0, 500) } : {}),
    ...(p.instructions?.trim() ? { instructions: p.instructions.trim().slice(0, 2000) } : {}),
    status: p.status,
    dataMode: p.dataMode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'researchProjects', p.projectId), projectCreatePayload);
    } else {
      const existing = await getDoc(doc(db, 'researchProjects', p.projectId));
      if (!existing.exists()) {
        await setDoc(doc(db, 'researchProjects', p.projectId), projectCreatePayload);
      } else {
        const existingStatus = existing.data().status;
        if (existingStatus === 'failed') {
          await updateDoc(doc(db, 'researchProjects', p.projectId), {
            status: p.status,
            updatedAt: serverTimestamp(),
          });
        } else if (existingStatus !== 'completed') {
          await updateDoc(doc(db, 'researchProjects', p.projectId), {
            title: clampNonEmpty(p.title, 'Untitled Research', 180),
            status: p.status,
            dataMode: p.dataMode,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, projectPath);
  }

  // Persist child collections sequentially after project exists
  await saveSourcesToFirestore(p.projectId, bundle.sources);

  for (const ar of bundle.agentResults) {
    const arPath = `agentResults/${ar.resultId}`;
    const cleanOutput = sanitizeFirestoreValue(ar.output || {});
    try {
      if (isNew) {
        await setDoc(doc(db, 'agentResults', ar.resultId), {
          resultId: ar.resultId,
          projectId: p.projectId,
          userId: currentUid,
          agentType: ar.agentType,
          status: ar.status,
          inputSummary: (ar.inputSummary || '').slice(0, 2000),
          output: cleanOutput,
          ...(ar.errorMessage ? { errorMessage: ar.errorMessage.slice(0, 1000) } : {}),
          ...(ar.completedAt ? { completedAt: ar.completedAt.slice(0, 64) } : {}),
          createdAt: serverTimestamp(),
        });
      } else {
        const snap = await getDoc(doc(db, 'agentResults', ar.resultId));
        if (!snap.exists()) {
          await setDoc(doc(db, 'agentResults', ar.resultId), {
            resultId: ar.resultId,
            projectId: p.projectId,
            userId: currentUid,
            agentType: ar.agentType,
            status: ar.status,
            inputSummary: (ar.inputSummary || '').slice(0, 2000),
            output: cleanOutput,
            ...(ar.errorMessage ? { errorMessage: ar.errorMessage.slice(0, 1000) } : {}),
            ...(ar.completedAt ? { completedAt: ar.completedAt.slice(0, 64) } : {}),
            createdAt: serverTimestamp(),
          });
        } else if (snap.data().status !== 'completed') {
          await updateDoc(doc(db, 'agentResults', ar.resultId), {
            status: ar.status,
            output: cleanOutput,
            errorMessage: (ar.errorMessage || '').slice(0, 1000),
            ...(ar.completedAt ? { completedAt: ar.completedAt.slice(0, 64) } : {}),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, arPath);
    }
  }

  for (const c of bundle.competitors.slice(0, 20)) {
    const cPath = `competitors/${c.competitorId}`;
    try {
      await setDoc(doc(db, 'competitors', c.competitorId), {
        competitorId: c.competitorId,
        projectId: p.projectId,
        userId: currentUid,
        name: clampNonEmpty(c.name, 'Competitor', 140),
        productInformation: (c.productInformation || '').slice(0, 2000),
        features: (c.features || []).filter((f) => typeof f === 'string').slice(0, 20).map((f) => f.slice(0, 200)),
        publishedPricing: (c.publishedPricing || 'Not publicly disclosed').slice(0, 200),
        ...(c.positioning ? { positioning: c.positioning.slice(0, 400) } : {}),
        sourceReferences: (c.sourceReferences || [])
          .filter((r) => typeof r === 'string')
          .slice(0, 20)
          .map((r) => r.slice(0, 300)),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, cPath);
    }
  }

  for (const fb of bundle.feedback.slice(0, 30)) {
    const fbPath = `customerFeedback/${fb.feedbackId}`;
    try {
      await setDoc(doc(db, 'customerFeedback', fb.feedbackId), {
        feedbackId: fb.feedbackId,
        projectId: p.projectId,
        userId: currentUid,
        reviewText: clampNonEmpty(fb.reviewText, 'Customer feedback', 4000),
        sentiment: fb.sentiment,
        themes: (fb.themes || []).filter((t) => typeof t === 'string').slice(0, 15).map((t) => t.slice(0, 100)),
        sourceReference: (fb.sourceReference || 'Research source').slice(0, 400),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, fbPath);
    }
  }

  for (const tr of bundle.trends.slice(0, 15)) {
    const trPath = `marketTrends/${tr.trendId}`;
    try {
      await setDoc(doc(db, 'marketTrends', tr.trendId), {
        trendId: tr.trendId,
        projectId: p.projectId,
        userId: currentUid,
        trendName: clampNonEmpty(tr.trendName, 'Market Trend', 180),
        trendDirection: tr.trendDirection,
        observations: (tr.observations || '').slice(0, 3000),
        forecast: (tr.forecast || '').slice(0, 2000),
        assumptions: (tr.assumptions || '').slice(0, 2000),
        confidenceExplanation: (tr.confidenceExplanation || '').slice(0, 2000),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, trPath);
    }
  }

  for (const rep of bundle.reports.slice(0, 10)) {
    const repPath = `researchReports/${rep.reportId}`;
    try {
      await setDoc(doc(db, 'researchReports', rep.reportId), {
        reportId: rep.reportId,
        projectId: p.projectId,
        userId: currentUid,
        reportTitle: clampNonEmpty(rep.reportTitle, `${p.title} — Research Report`, 200),
        reportContent: sanitizeFirestoreValue(rep.reportContent),
        ...(rep.fileURL ? { fileURL: rep.fileURL.slice(0, 1000) } : {}),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, repPath);
    }
  }

  for (const al of bundle.alerts.slice(0, 15)) {
    const alPath = `alerts/${al.alertId}`;
    try {
      await setDoc(doc(db, 'alerts', al.alertId), {
        alertId: al.alertId,
        userId: currentUid,
        projectId: p.projectId,
        title: clampNonEmpty(al.title, 'Market Alert', 180),
        description: clampNonEmpty(al.description, 'Market signal detected', 2000),
        severity: al.severity,
        readStatus: Boolean(al.readStatus),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, alPath);
    }
  }
}

export async function loadResearchBundleFromFirestore(
  projectId: string,
  uid: string
): Promise<ResearchBundle | null> {
  const projPath = `researchProjects/${projectId}`;
  try {
    const projSnap = await getDoc(doc(db, 'researchProjects', projectId));
    if (!projSnap.exists()) return null;
    const pd = projSnap.data();
    const project: ResearchProject = {
      projectId: pd.projectId,
      userId: pd.userId,
      title: pd.title,
      product: pd.product,
      industry: pd.industry,
      country: pd.country,
      targetAudience: pd.targetAudience,
      objective: pd.objective,
      competitorNames: pd.competitorNames,
      instructions: pd.instructions,
      status: pd.status,
      dataMode: pd.dataMode,
      createdAt: toIsoString(pd.createdAt),
      updatedAt: toIsoString(pd.updatedAt),
    };

    const fetchScoped = async <T>(colName: string, mapper: (d: Record<string, unknown>) => T): Promise<T[]> => {
      const q = query(collection(db, colName), where('userId', '==', uid));
      const snap = await getDocs(q);
      return snap.docs
        .map((ds) => ds.data())
        .filter((d) => d.projectId === projectId)
        .map((d) => mapper(d));
    };

    const [sources, agentResults, competitors, feedback, trends, reports, alerts] = await Promise.all([
      fetchScoped<ResearchSource>('researchSources', (d) => ({
        sourceId: String(d.sourceId),
        projectId: String(d.projectId),
        userId: String(d.userId),
        sourceName: String(d.sourceName),
        sourceURL: d.sourceURL ? String(d.sourceURL) : undefined,
        sourceType: d.sourceType as ResearchSource['sourceType'],
        publicationDate: d.publicationDate ? String(d.publicationDate) : undefined,
        retrievedAt: String(d.retrievedAt),
        contentSummary: String(d.contentSummary),
        verificationStatus: d.verificationStatus as ResearchSource['verificationStatus'],
        createdAt: toIsoString(d.createdAt),
      })),
      fetchScoped<AgentResult>('agentResults', (d) => ({
        resultId: String(d.resultId),
        projectId: String(d.projectId),
        userId: String(d.userId),
        agentType: d.agentType as AgentResult['agentType'],
        status: d.status as AgentResult['status'],
        inputSummary: String(d.inputSummary),
        output: (d.output as Record<string, unknown>) || {},
        errorMessage: d.errorMessage ? String(d.errorMessage) : undefined,
        completedAt: d.completedAt ? String(d.completedAt) : undefined,
        createdAt: toIsoString(d.createdAt),
      })),
      fetchScoped<CompetitorRecord>('competitors', (d) => ({
        competitorId: String(d.competitorId),
        projectId: String(d.projectId),
        userId: String(d.userId),
        name: String(d.name),
        productInformation: String(d.productInformation),
        features: Array.isArray(d.features) ? (d.features as string[]) : [],
        publishedPricing: String(d.publishedPricing),
        positioning: d.positioning ? String(d.positioning) : undefined,
        sourceReferences: Array.isArray(d.sourceReferences) ? (d.sourceReferences as string[]) : [],
        createdAt: toIsoString(d.createdAt),
      })),
      fetchScoped<CustomerFeedback>('customerFeedback', (d) => ({
        feedbackId: String(d.feedbackId),
        projectId: String(d.projectId),
        userId: String(d.userId),
        reviewText: String(d.reviewText),
        sentiment: d.sentiment as CustomerFeedback['sentiment'],
        themes: Array.isArray(d.themes) ? (d.themes as string[]) : [],
        sourceReference: String(d.sourceReference),
        createdAt: toIsoString(d.createdAt),
      })),
      fetchScoped<MarketTrend>('marketTrends', (d) => ({
        trendId: String(d.trendId),
        projectId: String(d.projectId),
        userId: String(d.userId),
        trendName: String(d.trendName),
        trendDirection: d.trendDirection as MarketTrend['trendDirection'],
        observations: String(d.observations),
        forecast: String(d.forecast),
        assumptions: String(d.assumptions),
        confidenceExplanation: String(d.confidenceExplanation),
        createdAt: toIsoString(d.createdAt),
      })),
      fetchScoped<ResearchReport>('researchReports', (d) => ({
        reportId: String(d.reportId),
        projectId: String(d.projectId),
        userId: String(d.userId),
        reportTitle: String(d.reportTitle),
        reportContent: d.reportContent as ResearchReport['reportContent'],
        fileURL: d.fileURL ? String(d.fileURL) : undefined,
        createdAt: toIsoString(d.createdAt),
      })),
      fetchScoped<MarketAlert>('alerts', (d) => ({
        alertId: String(d.alertId),
        userId: String(d.userId),
        projectId: String(d.projectId),
        title: String(d.title),
        description: String(d.description),
        severity: d.severity as MarketAlert['severity'],
        readStatus: Boolean(d.readStatus),
        createdAt: toIsoString(d.createdAt),
      })),
    ]);

    return { project, sources, agentResults, competitors, feedback, trends, reports, alerts };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, projPath);
  }
}

export async function listAllUserAlertsFromFirestore(uid: string): Promise<MarketAlert[]> {
  const path = 'alerts';
  try {
    const q = query(collection(db, path), where('userId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((ds) => {
        const d = ds.data();
        return {
          alertId: d.alertId,
          userId: d.userId,
          projectId: d.projectId,
          title: d.title,
          description: d.description,
          severity: d.severity,
          readStatus: Boolean(d.readStatus),
          createdAt: toIsoString(d.createdAt),
        } as MarketAlert;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markAlertReadInFirestore(alertId: string): Promise<void> {
  const path = `alerts/${alertId}`;
  try {
    await updateDoc(doc(db, 'alerts', alertId), { readStatus: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectFromFirestore(projectId: string, uid: string): Promise<void> {
  const path = `researchProjects/${projectId}`;
  try {
    const colNames = [
      'researchSources',
      'agentResults',
      'competitors',
      'customerFeedback',
      'marketTrends',
      'researchReports',
      'alerts',
    ];

    for (const colName of colNames) {
      const q = query(collection(db, colName), where('userId', '==', uid));
      const snap = await getDocs(q);
      for (const ds of snap.docs) {
        if (ds.data().projectId === projectId) {
          await deleteDoc(doc(db, colName, ds.id));
        }
      }
    }

    await deleteDoc(doc(db, 'researchProjects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
