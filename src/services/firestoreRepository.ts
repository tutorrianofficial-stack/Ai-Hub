import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AIAccount,
  ActivityLog,
  AssetItem,
  HubDatabase,
  HubSettings,
  ProductionStage,
  ReminderItem,
  SkillRecord,
  StoryboardScene,
  VideoProject,
} from '../types/hub';
import { OperationType, db, handleFirestoreError } from './firebase';

function clamp(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function toIso(val: unknown, fallbackIso?: string): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return fallbackIso ?? new Date().toISOString();
}

function mapAccount(id: string, data: Record<string, unknown>): AIAccount {
  return {
    id,
    provider: data.provider as AIAccount['provider'],
    accountLabel: String(data.accountLabel ?? ''),
    email: String(data.email ?? ''),
    subscriptionType: data.subscriptionType as AIAccount['subscriptionType'],
    notes: String(data.notes ?? ''),
    status: data.status as AIAccount['status'],
    limitedAt: typeof data.limitedAt === 'string' ? data.limitedAt : null,
    estimatedResetAt: typeof data.estimatedResetAt === 'string' ? data.estimatedResetAt : null,
    usageHistory: Array.isArray(data.usageHistory)
      ? (data.usageHistory as AIAccount['usageHistory'])
      : [],
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapSkill(id: string, data: Record<string, unknown>): SkillRecord {
  return {
    id,
    name: String(data.name ?? ''),
    category: data.category as SkillRecord['category'],
    description: String(data.description ?? ''),
    source: String(data.source ?? ''),
    notes: String(data.notes ?? ''),
    fileName: typeof data.fileName === 'string' ? data.fileName : undefined,
    rawContent: typeof data.rawContent === 'string' ? data.rawContent : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapProject(id: string, data: Record<string, unknown>): VideoProject {
  return {
    id,
    title: String(data.title ?? ''),
    topic: String(data.topic ?? ''),
    platform: String(data.platform ?? ''),
    aspectRatio: data.aspectRatio as VideoProject['aspectRatio'],
    duration: String(data.duration ?? ''),
    style: data.style as VideoProject['style'],
    targetAudience: String(data.targetAudience ?? ''),
    hook: String(data.hook ?? ''),
    script: String(data.script ?? ''),
    visualDirection: String(data.visualDirection ?? ''),
    status: data.status as VideoProject['status'],
    scheduledDate: typeof data.scheduledDate === 'string' ? data.scheduledDate : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapScene(id: string, data: Record<string, unknown>): StoryboardScene {
  return {
    id,
    projectId: String(data.projectId ?? ''),
    sceneNumber: Number(data.sceneNumber ?? 1),
    duration: String(data.duration ?? ''),
    narration: String(data.narration ?? ''),
    onScreenText: String(data.onScreenText ?? ''),
    visualDescription: String(data.visualDescription ?? ''),
    imagePrompt: String(data.imagePrompt ?? ''),
    videoPrompt: String(data.videoPrompt ?? ''),
  };
}

function mapReminder(id: string, data: Record<string, unknown>): ReminderItem {
  return {
    id,
    title: String(data.title ?? ''),
    dateTime: String(data.dateTime ?? ''),
    type: data.type as ReminderItem['type'],
    relatedId: typeof data.relatedId === 'string' ? data.relatedId : undefined,
    notes: typeof data.notes === 'string' ? data.notes : undefined,
    completed: Boolean(data.completed),
  };
}

function mapAsset(id: string, data: Record<string, unknown>): AssetItem {
  return {
    id,
    title: String(data.title ?? ''),
    type: data.type as AssetItem['type'],
    projectTag: String(data.projectTag ?? ''),
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
    promptUsed: typeof data.promptUsed === 'string' ? data.promptUsed : undefined,
    notes: String(data.notes ?? ''),
    createdAt: toIso(data.createdAt),
  };
}

function mapActivity(id: string, data: Record<string, unknown>): ActivityLog {
  return {
    id,
    timestamp: String(data.timestamp ?? toIso(data.createdAt)),
    module: String(data.module ?? ''),
    action: String(data.action ?? ''),
    detail: String(data.detail ?? ''),
  };
}

export function subscribeUserCollections(
  uid: string,
  callbacks: {
    onAccounts: (items: AIAccount[]) => void;
    onSkills: (items: SkillRecord[]) => void;
    onProjects: (items: VideoProject[]) => void;
    onScenes: (items: StoryboardScene[]) => void;
    onReminders: (items: ReminderItem[]) => void;
    onAssets: (items: AssetItem[]) => void;
    onActivities: (items: ActivityLog[]) => void;
    onSettings: (settings: HubSettings | null) => void;
    onError: (err: unknown) => void;
  }
): () => void {
  const unsubscribers: Array<() => void> = [];

  const subCol = <T,>(
    subName: string,
    maxDocs: number,
    mapper: (id: string, data: Record<string, unknown>) => T,
    onData: (items: T[]) => void
  ) => {
    const path = `users/${uid}/${subName}`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(maxDocs));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const mapped = snap.docs.map((d) => mapper(d.id, d.data() as Record<string, unknown>));
        onData(mapped);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch (wrapped) {
          callbacks.onError(wrapped);
        }
      }
    );
    unsubscribers.push(unsub);
  };

  subCol('accounts', 250, mapAccount, (items) => {
    items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    callbacks.onAccounts(items);
  });
  subCol('skills', 200, mapSkill, (items) => {
    items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    callbacks.onSkills(items);
  });
  subCol('projects', 200, mapProject, (items) => {
    items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    callbacks.onProjects(items);
  });
  subCol('scenes', 500, mapScene, callbacks.onScenes);
  subCol('reminders', 200, mapReminder, callbacks.onReminders);
  subCol('assets', 200, mapAsset, (items) => {
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    callbacks.onAssets(items);
  });
  subCol('activities', 50, mapActivity, (items) => {
    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    callbacks.onActivities(items);
  });

  const settingsPath = `users/${uid}/settings`;
  const settingsRef = doc(db, settingsPath, 'workspace');
  unsubscribers.push(
    onSnapshot(
      settingsRef,
      (snap) => {
        if (!snap.exists()) {
          callbacks.onSettings(null);
          return;
        }
        const d = snap.data() as Record<string, unknown>;
        callbacks.onSettings({
          theme: d.theme === 'dark' ? 'dark' : 'light',
          locale: 'id-ID',
          timezone: 'Asia/Jakarta',
          creatorName: String(d.creatorName ?? 'Kreator Studio'),
          workspaceLabel: String(d.workspaceLabel ?? 'Ruang Kerja Utama'),
          googleCalendarPlanned: Boolean(d.googleCalendarPlanned),
        });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `${settingsPath}/workspace`);
        } catch (wrapped) {
          callbacks.onError(wrapped);
        }
      }
    )
  );

  return () => {
    for (const unsub of unsubscribers) unsub();
  };
}

export async function ensureWorkspaceSettings(
  uid: string,
  defaults: HubSettings
): Promise<void> {
  const path = `users/${uid}/settings/workspace`;
  const ref = doc(db, `users/${uid}/settings`, 'workspace');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        theme: defaults.theme,
        locale: 'id-ID',
        timezone: 'Asia/Jakarta',
        creatorName: clamp(defaults.creatorName, 100) || 'Kreator Studio',
        workspaceLabel: clamp(defaults.workspaceLabel, 120) || 'Ruang Kerja Utama',
        googleCalendarPlanned: Boolean(defaults.googleCalendarPlanned),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWorkspaceSettings(
  uid: string,
  settings: HubSettings
): Promise<void> {
  const path = `users/${uid}/settings/workspace`;
  const ref = doc(db, `users/${uid}/settings`, 'workspace');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        theme: settings.theme,
        locale: 'id-ID',
        timezone: 'Asia/Jakarta',
        creatorName: clamp(settings.creatorName, 100) || 'Kreator Studio',
        workspaceLabel: clamp(settings.workspaceLabel, 120) || 'Ruang Kerja Utama',
        googleCalendarPlanned: Boolean(settings.googleCalendarPlanned),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        theme: settings.theme,
        locale: 'id-ID',
        timezone: 'Asia/Jakarta',
        creatorName: clamp(settings.creatorName, 100) || 'Kreator Studio',
        workspaceLabel: clamp(settings.workspaceLabel, 120) || 'Ruang Kerja Utama',
        googleCalendarPlanned: Boolean(settings.googleCalendarPlanned),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logUserActivity(
  uid: string,
  module: string,
  action: string,
  detail: string
): Promise<void> {
  const id = sanitizeId(`act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${uid}/activities/${id}`;
  try {
    await setDoc(doc(db, `users/${uid}/activities`, id), {
      ownerId: uid,
      timestamp: new Date().toISOString().slice(0, 40),
      module: clamp(module, 80) || 'Sistem',
      action: clamp(action, 80) || 'Pembaruan',
      detail: clamp(detail, 500) || 'Perubahan disimpan.',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Accounts CRUD & Limit Tracking
export async function createAccountDoc(
  uid: string,
  account: Omit<AIAccount, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = sanitizeId(account.id);
  const path = `users/${uid}/accounts/${id}`;
  try {
    await setDoc(doc(db, `users/${uid}/accounts`, id), {
      ownerId: uid,
      provider: account.provider,
      accountLabel: clamp(account.accountLabel, 120),
      email: clamp(account.email, 160),
      subscriptionType: account.subscriptionType,
      notes: clamp(account.notes, 1000),
      status: account.status,
      limitedAt: account.limitedAt ? account.limitedAt.slice(0, 40) : null,
      estimatedResetAt: account.estimatedResetAt ? account.estimatedResetAt.slice(0, 40) : null,
      usageHistory: account.usageHistory.slice(0, 50),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccountDoc(
  uid: string,
  id: string,
  payload: Partial<Omit<AIAccount, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/accounts/${safeId}`;
  const updateBody: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (payload.provider !== undefined) updateBody.provider = payload.provider;
  if (payload.accountLabel !== undefined)
    updateBody.accountLabel = clamp(payload.accountLabel, 120);
  if (payload.email !== undefined) updateBody.email = clamp(payload.email, 160);
  if (payload.subscriptionType !== undefined)
    updateBody.subscriptionType = payload.subscriptionType;
  if (payload.notes !== undefined) updateBody.notes = clamp(payload.notes, 1000);
  if (payload.status !== undefined) updateBody.status = payload.status;
  if (payload.limitedAt !== undefined)
    updateBody.limitedAt = payload.limitedAt ? payload.limitedAt.slice(0, 40) : null;
  if (payload.estimatedResetAt !== undefined)
    updateBody.estimatedResetAt = payload.estimatedResetAt
      ? payload.estimatedResetAt.slice(0, 40)
      : null;
  if (payload.usageHistory !== undefined)
    updateBody.usageHistory = payload.usageHistory.slice(0, 50);

  try {
    await updateDoc(doc(db, `users/${uid}/accounts`, safeId), updateBody);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccountDoc(uid: string, id: string): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/accounts/${safeId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/accounts`, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Skills CRUD
export async function createSkillDoc(
  uid: string,
  skill: Omit<SkillRecord, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = sanitizeId(skill.id);
  const path = `users/${uid}/skills/${id}`;
  const body: Record<string, unknown> = {
    ownerId: uid,
    name: clamp(skill.name, 140),
    category: skill.category,
    description: clamp(skill.description, 2000),
    source: clamp(skill.source, 200),
    notes: clamp(skill.notes, 1500),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (skill.fileName) body.fileName = clamp(skill.fileName, 160);
  if (skill.rawContent) body.rawContent = clamp(skill.rawContent, 20000);

  try {
    await setDoc(doc(db, `users/${uid}/skills`, id), body);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSkillDoc(
  uid: string,
  id: string,
  payload: Partial<Omit<SkillRecord, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/skills/${safeId}`;
  const body: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (payload.name !== undefined) body.name = clamp(payload.name, 140);
  if (payload.category !== undefined) body.category = payload.category;
  if (payload.description !== undefined) body.description = clamp(payload.description, 2000);
  if (payload.source !== undefined) body.source = clamp(payload.source, 200);
  if (payload.notes !== undefined) body.notes = clamp(payload.notes, 1500);
  if (payload.fileName !== undefined && payload.fileName)
    body.fileName = clamp(payload.fileName, 160);
  if (payload.rawContent !== undefined && payload.rawContent)
    body.rawContent = clamp(payload.rawContent, 20000);

  try {
    await updateDoc(doc(db, `users/${uid}/skills`, safeId), body);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSkillDoc(uid: string, id: string): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/skills/${safeId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/skills`, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Projects CRUD
export async function createProjectDoc(
  uid: string,
  project: Omit<VideoProject, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = sanitizeId(project.id);
  const path = `users/${uid}/projects/${id}`;
  const body: Record<string, unknown> = {
    ownerId: uid,
    title: clamp(project.title, 180),
    topic: clamp(project.topic, 160),
    platform: clamp(project.platform, 80) || 'YouTube',
    aspectRatio: project.aspectRatio,
    duration: clamp(project.duration, 20) || '01:00',
    style: project.style,
    targetAudience: clamp(project.targetAudience, 300),
    hook: clamp(project.hook, 500),
    script: clamp(project.script, 20000),
    visualDirection: clamp(project.visualDirection, 2000),
    status: project.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (project.scheduledDate) body.scheduledDate = project.scheduledDate.slice(0, 40);

  try {
    await setDoc(doc(db, `users/${uid}/projects`, id), body);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProjectDoc(
  uid: string,
  id: string,
  payload: Partial<Omit<VideoProject, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/projects/${safeId}`;
  const body: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (payload.title !== undefined) body.title = clamp(payload.title, 180);
  if (payload.topic !== undefined) body.topic = clamp(payload.topic, 160);
  if (payload.platform !== undefined) body.platform = clamp(payload.platform, 80);
  if (payload.aspectRatio !== undefined) body.aspectRatio = payload.aspectRatio;
  if (payload.duration !== undefined) body.duration = clamp(payload.duration, 20);
  if (payload.style !== undefined) body.style = payload.style;
  if (payload.targetAudience !== undefined)
    body.targetAudience = clamp(payload.targetAudience, 300);
  if (payload.hook !== undefined) body.hook = clamp(payload.hook, 500);
  if (payload.script !== undefined) body.script = clamp(payload.script, 20000);
  if (payload.visualDirection !== undefined)
    body.visualDirection = clamp(payload.visualDirection, 2000);
  if (payload.status !== undefined) body.status = payload.status;
  if (payload.scheduledDate !== undefined && payload.scheduledDate)
    body.scheduledDate = payload.scheduledDate.slice(0, 40);

  try {
    await updateDoc(doc(db, `users/${uid}/projects`, safeId), body);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function changeProjectStageDoc(
  uid: string,
  id: string,
  status: ProductionStage
): Promise<void> {
  return updateProjectDoc(uid, id, { status });
}

export async function deleteProjectDoc(uid: string, id: string): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/projects/${safeId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/projects`, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Storyboard Scenes CRUD
export async function createSceneDoc(uid: string, scene: StoryboardScene): Promise<void> {
  const id = sanitizeId(scene.id);
  const path = `users/${uid}/scenes/${id}`;
  try {
    await setDoc(doc(db, `users/${uid}/scenes`, id), {
      ownerId: uid,
      projectId: sanitizeId(scene.projectId),
      sceneNumber: Math.max(1, Math.min(500, Math.round(scene.sceneNumber))),
      duration: clamp(scene.duration, 20) || '00:05',
      narration: clamp(scene.narration, 3000),
      onScreenText: clamp(scene.onScreenText, 300),
      visualDescription: clamp(scene.visualDescription, 2000),
      imagePrompt: clamp(scene.imagePrompt, 3000),
      videoPrompt: clamp(scene.videoPrompt, 3000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSceneDoc(
  uid: string,
  id: string,
  payload: Partial<StoryboardScene>
): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/scenes/${safeId}`;
  const body: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (payload.sceneNumber !== undefined)
    body.sceneNumber = Math.max(1, Math.min(500, Math.round(payload.sceneNumber)));
  if (payload.duration !== undefined) body.duration = clamp(payload.duration, 20);
  if (payload.narration !== undefined) body.narration = clamp(payload.narration, 3000);
  if (payload.onScreenText !== undefined)
    body.onScreenText = clamp(payload.onScreenText, 300);
  if (payload.visualDescription !== undefined)
    body.visualDescription = clamp(payload.visualDescription, 2000);
  if (payload.imagePrompt !== undefined) body.imagePrompt = clamp(payload.imagePrompt, 3000);
  if (payload.videoPrompt !== undefined) body.videoPrompt = clamp(payload.videoPrompt, 3000);

  try {
    await updateDoc(doc(db, `users/${uid}/scenes`, safeId), body);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSceneDoc(uid: string, id: string): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/scenes/${safeId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/scenes`, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Reminders CRUD
export async function createReminderDoc(uid: string, reminder: ReminderItem): Promise<void> {
  const id = sanitizeId(reminder.id);
  const path = `users/${uid}/reminders/${id}`;
  const body: Record<string, unknown> = {
    ownerId: uid,
    title: clamp(reminder.title, 180),
    dateTime: clamp(reminder.dateTime, 40) || new Date().toISOString(),
    type: reminder.type,
    completed: Boolean(reminder.completed),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (reminder.relatedId) body.relatedId = sanitizeId(reminder.relatedId);
  if (reminder.notes) body.notes = clamp(reminder.notes, 1000);

  try {
    await setDoc(doc(db, `users/${uid}/reminders`, id), body);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleReminderDoc(
  uid: string,
  id: string,
  nextCompleted: boolean
): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/reminders/${safeId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/reminders`, safeId), {
      completed: nextCompleted,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReminderDoc(uid: string, id: string): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/reminders/${safeId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/reminders`, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Assets CRUD
export async function createAssetDoc(
  uid: string,
  asset: Omit<AssetItem, 'createdAt'>
): Promise<void> {
  const id = sanitizeId(asset.id);
  const path = `users/${uid}/assets/${id}`;
  const body: Record<string, unknown> = {
    ownerId: uid,
    title: clamp(asset.title, 160),
    type: asset.type,
    projectTag: clamp(asset.projectTag, 160) || 'Umum',
    notes: clamp(asset.notes, 1500),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (asset.imageUrl) body.imageUrl = asset.imageUrl.slice(0, 300000);
  if (asset.promptUsed) body.promptUsed = clamp(asset.promptUsed, 3000);

  try {
    await setDoc(doc(db, `users/${uid}/assets`, id), body);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAssetDoc(uid: string, id: string): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `users/${uid}/assets/${safeId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/assets`, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface MigrationSummary {
  accountsAdded: number;
  skillsAdded: number;
  projectsAdded: number;
  scenesAdded: number;
  remindersAdded: number;
  assetsAdded: number;
  skippedDuplicates: number;
}

export async function migrateLocalDataToFirestore(
  uid: string,
  localDb: HubDatabase,
  options: { includeSecondaryCollections: boolean }
): Promise<MigrationSummary> {
  const summary: MigrationSummary = {
    accountsAdded: 0,
    skillsAdded: 0,
    projectsAdded: 0,
    scenesAdded: 0,
    remindersAdded: 0,
    assetsAdded: 0,
    skippedDuplicates: 0,
  };

  // Load existing Firestore docs to prevent duplicates
  const fetchExisting = async (subName: string) => {
    const path = `users/${uid}/${subName}`;
    try {
      const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));
      const snap = await getDocs(q);
      return snap.docs;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const [existingAccounts, existingSkills, existingProjects, existingScenes, existingReminders, existingAssets] =
    await Promise.all([
      fetchExisting('accounts'),
      fetchExisting('skills'),
      fetchExisting('projects'),
      options.includeSecondaryCollections ? fetchExisting('scenes') : Promise.resolve([]),
      options.includeSecondaryCollections ? fetchExisting('reminders') : Promise.resolve([]),
      options.includeSecondaryCollections ? fetchExisting('assets') : Promise.resolve([]),
    ]);

  const existingAccIds = new Set(existingAccounts.map((d) => d.id));
  const existingAccKeys = new Set(
    existingAccounts.map((d) => {
      const data = d.data();
      return `${String(data.provider ?? '').toLowerCase()}::${String(data.email ?? '').toLowerCase()}`;
    })
  );

  const existingSkillIds = new Set(existingSkills.map((d) => d.id));
  const existingSkillKeys = new Set(
    existingSkills.map((d) => {
      const data = d.data();
      return `${String(data.name ?? '').toLowerCase()}::${String(data.category ?? '').toLowerCase()}`;
    })
  );

  const existingProjIds = new Set(existingProjects.map((d) => d.id));
  const existingProjTitles = new Set(
    existingProjects.map((d) => String(d.data().title ?? '').toLowerCase())
  );

  const existingSceneIds = new Set(existingScenes.map((d) => d.id));
  const existingRemIds = new Set(existingReminders.map((d) => d.id));
  const existingAssetIds = new Set(existingAssets.map((d) => d.id));

  type BatchOp = { pathCol: string; docId: string; data: Record<string, unknown> };
  const primaryOps: BatchOp[] = [];
  const dependentOps: BatchOp[] = [];
  const validProjectIds = new Set(existingProjIds);

  for (const acc of localDb.accounts) {
    const safeId = sanitizeId(acc.id);
    const dedupeKey = `${acc.provider.toLowerCase()}::${acc.email.toLowerCase()}`;
    if (existingAccIds.has(safeId) || existingAccKeys.has(dedupeKey)) {
      summary.skippedDuplicates += 1;
      continue;
    }
    existingAccIds.add(safeId);
    existingAccKeys.add(dedupeKey);
    summary.accountsAdded += 1;
    primaryOps.push({
      pathCol: `users/${uid}/accounts`,
      docId: safeId,
      data: {
        ownerId: uid,
        provider: acc.provider,
        accountLabel: clamp(acc.accountLabel, 120) || 'Akun AI',
        email: clamp(acc.email, 160) || 'akun@domain.id',
        subscriptionType: acc.subscriptionType,
        notes: clamp(acc.notes, 1000),
        status: acc.status,
        limitedAt: acc.limitedAt ? acc.limitedAt.slice(0, 40) : null,
        estimatedResetAt: acc.estimatedResetAt ? acc.estimatedResetAt.slice(0, 40) : null,
        usageHistory: (acc.usageHistory ?? []).slice(0, 50),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const skill of localDb.skills) {
    const safeId = sanitizeId(skill.id);
    const dedupeKey = `${skill.name.toLowerCase()}::${skill.category.toLowerCase()}`;
    if (existingSkillIds.has(safeId) || existingSkillKeys.has(dedupeKey)) {
      summary.skippedDuplicates += 1;
      continue;
    }
    existingSkillIds.add(safeId);
    existingSkillKeys.add(dedupeKey);
    summary.skillsAdded += 1;
    const data: Record<string, unknown> = {
      ownerId: uid,
      name: clamp(skill.name, 140) || 'Skill',
      category: skill.category,
      description: clamp(skill.description, 2000) || '-',
      source: clamp(skill.source, 200),
      notes: clamp(skill.notes, 1500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (skill.fileName) data.fileName = clamp(skill.fileName, 160);
    if (skill.rawContent) data.rawContent = clamp(skill.rawContent, 20000);
    primaryOps.push({
      pathCol: `users/${uid}/skills`,
      docId: safeId,
      data,
    });
  }

  if (options.includeSecondaryCollections) {
    for (const proj of localDb.projects) {
      const safeId = sanitizeId(proj.id);
      const titleKey = proj.title.toLowerCase();
      if (existingProjIds.has(safeId) || existingProjTitles.has(titleKey)) {
        summary.skippedDuplicates += 1;
        continue;
      }
      existingProjIds.add(safeId);
      existingProjTitles.add(titleKey);
      validProjectIds.add(safeId);
      summary.projectsAdded += 1;
      const data: Record<string, unknown> = {
        ownerId: uid,
        title: clamp(proj.title, 180) || 'Proyek Video',
        topic: clamp(proj.topic, 160) || 'Umum',
        platform: clamp(proj.platform, 80) || 'YouTube',
        aspectRatio: proj.aspectRatio,
        duration: clamp(proj.duration, 20) || '01:00',
        style: proj.style,
        targetAudience: clamp(proj.targetAudience, 300),
        hook: clamp(proj.hook, 500),
        script: clamp(proj.script, 20000),
        visualDirection: clamp(proj.visualDirection, 2000),
        status: proj.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (proj.scheduledDate) data.scheduledDate = proj.scheduledDate.slice(0, 40);
      primaryOps.push({
        pathCol: `users/${uid}/projects`,
        docId: safeId,
        data,
      });
    }

    for (const rem of localDb.reminders) {
      const safeId = sanitizeId(rem.id);
      if (existingRemIds.has(safeId)) {
        summary.skippedDuplicates += 1;
        continue;
      }
      existingRemIds.add(safeId);
      summary.remindersAdded += 1;
      const data: Record<string, unknown> = {
        ownerId: uid,
        title: clamp(rem.title, 180) || 'Pengingat',
        dateTime: clamp(rem.dateTime, 40) || new Date().toISOString(),
        type: rem.type,
        completed: Boolean(rem.completed),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (rem.relatedId) data.relatedId = sanitizeId(rem.relatedId);
      if (rem.notes) data.notes = clamp(rem.notes, 1000);
      primaryOps.push({
        pathCol: `users/${uid}/reminders`,
        docId: safeId,
        data,
      });
    }

    for (const asset of localDb.assets) {
      const safeId = sanitizeId(asset.id);
      if (existingAssetIds.has(safeId)) {
        summary.skippedDuplicates += 1;
        continue;
      }
      existingAssetIds.add(safeId);
      summary.assetsAdded += 1;
      const data: Record<string, unknown> = {
        ownerId: uid,
        title: clamp(asset.title, 160) || 'Aset',
        type: asset.type,
        projectTag: clamp(asset.projectTag, 160) || 'Umum',
        notes: clamp(asset.notes, 1500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (asset.imageUrl && asset.imageUrl.length <= 300000) {
        data.imageUrl = asset.imageUrl;
      }
      if (asset.promptUsed) data.promptUsed = clamp(asset.promptUsed, 3000);
      primaryOps.push({
        pathCol: `users/${uid}/assets`,
        docId: safeId,
        data,
      });
    }

    // Dependent scenes run in second batch pass after projects exist
    for (const sc of localDb.scenes) {
      const safeId = sanitizeId(sc.id);
      const safeProjId = sanitizeId(sc.projectId);
      if (existingSceneIds.has(safeId) || !validProjectIds.has(safeProjId)) {
        summary.skippedDuplicates += 1;
        continue;
      }
      existingSceneIds.add(safeId);
      summary.scenesAdded += 1;
      dependentOps.push({
        pathCol: `users/${uid}/scenes`,
        docId: safeId,
        data: {
          ownerId: uid,
          projectId: safeProjId,
          sceneNumber: Math.max(1, Math.min(500, Math.round(sc.sceneNumber))),
          duration: clamp(sc.duration, 20) || '00:05',
          narration: clamp(sc.narration, 3000),
          onScreenText: clamp(sc.onScreenText, 300),
          visualDescription: clamp(sc.visualDescription, 2000),
          imagePrompt: clamp(sc.imagePrompt, 3000),
          videoPrompt: clamp(sc.videoPrompt, 3000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  const commitChunked = async (ops: BatchOp[]) => {
    for (let i = 0; i < ops.length; i += 400) {
      const chunk = ops.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.set(doc(db, item.pathCol, item.docId), item.data);
      }
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, chunk[0]?.pathCol ?? `users/${uid}`);
      }
    }
  };

  if (primaryOps.length > 0) await commitChunked(primaryOps);
  if (dependentOps.length > 0) await commitChunked(dependentOps);

  return summary;
}
