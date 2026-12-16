export type Language = 'ar' | 'en';

export type SentimentTone = 'pos' | 'mid' | 'neg';

export type IconName =
  | 'chart'
  | 'users'
  | 'star'
  | 'bell'
  | 'book'
  | 'refresh'
  | 'down'
  | 'uni'
  | 'layers'
  | 'search'
  | 'upload'
  | 'sliders'
  | 'compare'
  | 'sparkles'
  | 'file'
  | 'moon'
  | 'sun'
  | 'shield'
  | 'check'
  | 'alert'
  | 'trendUp'
  | 'trendDown'
  | 'chat'
  | 'grid'
  | 'plus'
  | 'trash'
  | 'x'
  | 'send'
  | 'globe'
  | 'link'
  | 'edit';

export interface College {
  id: string;
  name: string;
  nameEn: string;
  shortName: string;
  shortNameEn: string;
  levelsCount: 4 | 5;
  degreeNoteAr: string;
  degreeNoteEn: string;
}

export interface SectionTemplate {
  id: string;
  name: string;
  questions: readonly string[];
}

export interface Question {
  text: string;
  counts: number[];
  mean: number;
}

export interface Section {
  id: string;
  name: string;
  mean: number;
  questions: Question[];
}

export interface Comment {
  text: string;
  tone: SentimentTone;
  topics?: string[];
}

export interface TermScore {
  term: string;
  mean: number;
  respondents: number;
}

export interface Subject {
  id: string;
  name: string;
  college: string;
  level: number;
  instructor: string;
  respondents: number;
  enrolled: number | null;
  openCount: number;
  mean: number;
  sections: Section[];
  comments: Comment[];
  termHistory: TermScore[];
  source: 'demo' | 'imported' | 'google_form';
}

export interface GoogleFormLinkConfig {
  url: string;
  college: string;
  level: number;
  subjectName: string;
  instructor: string;
  enrolled: number;
  lastSyncedAt?: string;
}

export type SortOption =
  | 'mean_desc'
  | 'mean_asc'
  | 'participation_desc'
  | 'polarization_desc'
  | 'trend_desc';

export interface FilterState {
  college: string;
  level: number;
  search: string;
  onlyAlerted: boolean;
  sortBy: SortOption;
}

export type ActionStatus = 'pending' | 'in_progress' | 'done';
export type ActionPriority = 'high' | 'medium' | 'low';

export interface ActionPlanItem {
  id: string;
  subjectId: string;
  title: string;
  owner: string;
  priority: ActionPriority;
  status: ActionStatus;
  source: 'manual' | 'ai';
  createdAt: string;
}

export interface AppSettings {
  language: Language;
  threshold: number;
  theme: 'light' | 'dark';
  aiMode: 'local' | 'gemini';
  geminiApiKey: string;
  autoSyncSeconds: number;
}

export interface SubjectPeerStats {
  peers: Subject[];
  levelAverage: number;
  rank: number;
  diffFromLevel: number;
  zScore: number;
}

export interface SampleReliability {
  rate: number | null;
  level: 'high' | 'medium' | 'low' | 'unknown';
  label: string;
  note: string;
}

export interface TopicAnalysis {
  id: string;
  label: string;
  totalCount: number;
  negativeCount: number;
  positiveCount: number;
  sampleComments: string[];
}

export interface SubjectAiReport {
  riskScore: number;
  riskLabel: string;
  riskTier: 'high' | 'medium' | 'low';
  executiveSummary: string;
  strengths: string[];
  weaknesses: string[];
  rootCauses: string[];
  recommendedActions: Array<{
    title: string;
    owner: string;
    priority: ActionPriority;
  }>;
  topics: TopicAnalysis[];
  reasoning: Array<{
    ruleId: string;
    bindings: Record<string, string>;
    derived: { predicate: string; args: string[] };
  }>;
  plan: {
    algorithm: 'astar';
    found: boolean;
    plan: Array<{
      id: string;
      nameAr: string;
      nameEn: string;
      targetSection: string;
      effect: number;
      costHours: number;
    }>;
    totalCost: number;
    finalMean: number;
    nodesExpanded: number;
    maxFrontier: number;
    ms: number;
  } | null;
  academicBasis: Array<{ chapter: number; concept: string }>;
  explanation: {
    agentType: string;
    riskUses: string[];
    planningObjective: string;
    note: string;
  };
}

export interface AiChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  engineLabel?: string;
  timestamp: string;
}
