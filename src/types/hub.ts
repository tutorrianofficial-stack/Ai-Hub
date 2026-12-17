export type NavModule =
  | 'dashboard'
  | 'accounts'
  | 'skills'
  | 'studio'
  | 'storyboard'
  | 'calendar'
  | 'assets'
  | 'tracker'
  | 'settings';

export type AccountStatus = 'ready' | 'limited' | 'waiting_reset';

export type AIProvider =
  | 'Claude'
  | 'ChatGPT'
  | 'Gemini'
  | 'Midjourney'
  | 'Runway'
  | 'ElevenLabs'
  | 'Kling AI'
  | 'Sora'
  | 'Lainnya';

export type SubscriptionType = 'Free' | 'Plus' | 'Pro' | 'Team' | 'Enterprise' | 'API Tier';

export interface AccountUsageEntry {
  id: string;
  timestamp: string;
  action: 'marked_limited' | 'manual_reset' | 'adjusted_reset' | 'created' | 'edited';
  note: string;
}

export interface AIAccount {
  id: string;
  provider: AIProvider;
  accountLabel: string;
  email: string;
  subscriptionType: SubscriptionType;
  notes: string;
  status: AccountStatus;
  limitedAt: string | null;
  estimatedResetAt: string | null;
  usageHistory: AccountUsageEntry[];
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export type SkillCategory =
  | 'Storytelling'
  | 'Scriptwriting'
  | 'Motion Graphics'
  | 'Visual Design'
  | 'Storyboarding'
  | 'Image Generation'
  | 'Video Production';

export interface SkillRecord {
  id: string;
  name: string;
  category: SkillCategory;
  description: string;
  source: string;
  notes: string;
  fileName?: string;
  rawContent?: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5';

export type VideoStyle =
  | 'Storytelling'
  | 'Edukasi'
  | 'Dokumenter'
  | 'Kinetic Typography'
  | 'Motion Graphics'
  | 'Animasi Karakter 3D'
  | 'Infografik Ilustrasi';

export type ProductionStage =
  | 'Idea'
  | 'Planning'
  | 'Script'
  | 'Storyboard'
  | 'Production'
  | 'Editing'
  | 'Published';

export interface VideoProject {
  id: string;
  title: string;
  topic: string;
  platform: string;
  aspectRatio: AspectRatio;
  duration: string;
  style: VideoStyle;
  targetAudience: string;
  hook: string;
  script: string;
  visualDirection: string;
  status: ProductionStage;
  scheduledDate?: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface StoryboardScene {
  id: string;
  projectId: string;
  sceneNumber: number;
  duration: string;
  narration: string;
  onScreenText: string;
  visualDescription: string;
  imagePrompt: string;
  videoPrompt: string;
}

export type ReminderType = 'reset' | 'production' | 'publish';

export interface ReminderItem {
  id: string;
  title: string;
  dateTime: string;
  type: ReminderType;
  relatedId?: string;
  notes?: string;
  completed: boolean;
  isDemo?: boolean;
}

export type AssetType = 'Karakter' | 'Ilustrasi' | 'Gambar' | 'Audio & SFX' | 'Lainnya';

export interface AssetItem {
  id: string;
  title: string;
  type: AssetType;
  projectTag: string;
  imageUrl?: string;
  promptUsed?: string;
  notes: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  module: string;
  action: string;
  detail: string;
  isDemo?: boolean;
}

export interface HubSettings {
  theme: 'light' | 'dark';
  locale: 'id-ID';
  timezone: 'Asia/Jakarta';
  creatorName: string;
  workspaceLabel: string;
  googleCalendarPlanned: boolean;
}

export interface HubDatabase {
  version: number;
  accounts: AIAccount[];
  skills: SkillRecord[];
  projects: VideoProject[];
  scenes: StoryboardScene[];
  reminders: ReminderItem[];
  assets: AssetItem[];
  activities: ActivityLog[];
  settings: HubSettings;
}
