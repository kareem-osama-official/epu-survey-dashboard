import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { binarySearch, mergeSort } from '@/algorithms';
import { DEFAULT_ALERT_THRESHOLD } from '@/data/constants';
import { DEMO_SUBJECTS } from '@/data/mockSubjects';
import { UI_TEXT, type UiDictionary } from '@/i18n/translations';
import type {
  ActionPlanItem,
  ActionPriority,
  ActionStatus,
  AppSettings,
  FilterState,
  GoogleFormLinkConfig,
  Language,
  Subject,
} from '@/types/survey';
import { formatCurrentTime, formatSyncTimestamp } from '@/utils/formatters';
import { fetchGoogleFormResponses } from '@/utils/googleSheetsSync';
import { downloadDataSnapshot, type SurveyDataSnapshot } from '@/utils/dataPortability';

const STORAGE_KEYS = {
  IMPORTED: 'epu_imported_subjects_v1',
  GOOGLE_FORM_SUBJECTS: 'epu_google_form_subjects_v1',
  GOOGLE_FORM_LINK: 'epu_google_form_link_v1',
  SUBJECT_OVERRIDES: 'epu_subject_overrides_v1',
  SETTINGS: 'epu_dashboard_settings_v1',
  ACTIONS: 'epu_action_plans_v1',
  FILTERS: 'epu_dashboard_filters_v1',
  GEMINI_KEY: 'epu_gemini_session_key_v1',
} as const;

const DEFAULT_SETTINGS: AppSettings = {
  language: 'ar',
  threshold: DEFAULT_ALERT_THRESHOLD,
  theme: 'light',
  aiMode: 'local',
  geminiApiKey: '',
  autoSyncSeconds: 300,
};

const DEFAULT_FILTERS: FilterState = {
  college: 'cs',
  level: 2,
  search: '',
  onlyAlerted: false,
  sortBy: 'mean_desc',
};

export function replaceSubjectsById(previous: Subject[], incoming: Subject[]): Subject[] {
  const byId = new Map(previous.map((subject) => [subject.id, subject]));
  incoming.forEach((subject) => byId.set(subject.id, subject));
  return Array.from(byId.values());
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface SurveyContextValue {
  allSubjects: Subject[];
  accessibleSubjects: Subject[];
  getSubjectById: (id: string) => Subject | undefined;
  importedCount: number;
  googleFormConfig: GoogleFormLinkConfig | null;
  filters: FilterState;
  setFilters: (next: FilterState) => void;
  isDemoData: boolean;
  syncFailure: boolean;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  lang: Language;
  t: UiDictionary;
  toggleLanguage: () => void;
  actionPlans: ActionPlanItem[];
  addActionPlan: (item: {
    subjectId: string;
    title: string;
    owner: string;
    priority: ActionPriority;
    source: 'manual' | 'ai';
  }) => void;
  cycleActionStatus: (actionId: string) => void;
  deleteActionPlan: (actionId: string) => void;
  importSubjects: (incoming: Subject[]) => void;
  clearImportedSubjects: () => void;
  connectGoogleForm: (config: GoogleFormLinkConfig, subjects: Subject[]) => void;
  disconnectGoogleForm: () => void;
  exportData: () => void;
  replaceStore: (snapshot: SurveyDataSnapshot) => void;
  updateSubjectMeta: (
    subjectId: string,
    patch: { name: string; instructor: string; enrolled: number | null }
  ) => void;
  lastSyncStamp: string;
  toastMessage: string | null;
  notify: (msg: string) => void;
}

const SurveyContext = createContext<SurveyContextValue | null>(null);

export function SurveyProvider({ children }: { children: ReactNode }) {
  const [importedSubjects, setImportedSubjects] = useState<Subject[]>(() =>
    readStorage<Subject[]>(STORAGE_KEYS.IMPORTED, [])
  );

  const [googleFormSubjects, setGoogleFormSubjects] = useState<Subject[]>(() =>
    readStorage<Subject[]>(STORAGE_KEYS.GOOGLE_FORM_SUBJECTS, [])
  );

  const [googleFormConfig, setGoogleFormConfig] = useState<GoogleFormLinkConfig | null>(() =>
    readStorage<GoogleFormLinkConfig | null>(STORAGE_KEYS.GOOGLE_FORM_LINK, null)
  );

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = readStorage<Partial<AppSettings>>(STORAGE_KEYS.SETTINGS, {});
    const sessionKey = sessionStorage.getItem(STORAGE_KEYS.GEMINI_KEY) ?? '';
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      geminiApiKey: sessionKey,
    };
  });

  const [actionPlans, setActionPlans] = useState<ActionPlanItem[]>(() =>
    readStorage<ActionPlanItem[]>(STORAGE_KEYS.ACTIONS, [])
  );

  const [subjectOverrides, setSubjectOverrides] = useState<
    Record<string, { name: string; instructor: string; enrolled: number | null }>
  >(() => readStorage(STORAGE_KEYS.SUBJECT_OVERRIDES, {}));

  const [filters, setFilters] = useState<FilterState>(() =>
    readStorage<FilterState>(STORAGE_KEYS.FILTERS, DEFAULT_FILTERS)
  );
  const [syncFailure, setSyncFailure] = useState(false);
  const [lastSyncStamp, setLastSyncStamp] = useState(() => formatSyncTimestamp());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const lang = settings.language;
  const t = UI_TEXT[lang];

  const allSubjects = useMemo(() => {
    const realSubjects = replaceSubjectsById(googleFormSubjects, importedSubjects);
    const merged = realSubjects.length ? realSubjects : DEMO_SUBJECTS;
    return merged.map((sub) => {
      const ov = subjectOverrides[sub.id];
      return ov ? { ...sub, ...ov } : sub;
    });
  }, [googleFormSubjects, importedSubjects, subjectOverrides]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.title = t.pageTitle;
  }, [settings.theme, lang, t.pageTitle]);

  const syncGoogleFormNow = useCallback(async (cfg: GoogleFormLinkConfig) => {
    try {
      const result = await fetchGoogleFormResponses(cfg.url, {
        college: cfg.college,
        level: cfg.level,
        subjectName: cfg.subjectName,
        instructor: cfg.instructor,
        enrolled: cfg.enrolled,
      });
      const stamp = formatSyncTimestamp();
      setGoogleFormSubjects(result.subjects);
      setSyncFailure(false);
      setGoogleFormConfig((prev) => (prev ? { ...prev, lastSyncedAt: stamp } : prev));
      setLastSyncStamp(stamp);
    } catch {
      setSyncFailure(true);
      // في حالة انقطاع الشبكة المؤقت أثناء المزامنة التلقائية، نحافظ على آخر نسخة محفوظة
    }
  }, []);

  const isDemoData = googleFormSubjects.length + importedSubjects.length === 0;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FILTERS, JSON.stringify(filters));
    } catch {
      // Ignore storage quota errors
    }
  }, [filters]);

  // مزامنة تلقائية دورية للبيانات المحلية + Google Forms + تبويبات المتصفح
  useEffect(() => {
    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.IMPORTED) {
        setImportedSubjects(readStorage<Subject[]>(STORAGE_KEYS.IMPORTED, []));
        setLastSyncStamp(formatSyncTimestamp());
      } else if (event.key === STORAGE_KEYS.GOOGLE_FORM_SUBJECTS) {
        setGoogleFormSubjects(readStorage<Subject[]>(STORAGE_KEYS.GOOGLE_FORM_SUBJECTS, []));
        setLastSyncStamp(formatSyncTimestamp());
      } else if (event.key === STORAGE_KEYS.ACTIONS) {
        setActionPlans(readStorage<ActionPlanItem[]>(STORAGE_KEYS.ACTIONS, []));
        setLastSyncStamp(formatSyncTimestamp());
      } else if (event.key === STORAGE_KEYS.SETTINGS) {
        const nextSaved = readStorage<Partial<AppSettings>>(STORAGE_KEYS.SETTINGS, {});
        setSettings((prev) => ({ ...prev, ...nextSaved }));
        setLastSyncStamp(formatSyncTimestamp());
      }
    };

    window.addEventListener('storage', handleStorageSync);

    if (settings.autoSyncSeconds <= 0) {
      return () => window.removeEventListener('storage', handleStorageSync);
    }

    const timer = window.setInterval(() => {
      setImportedSubjects(readStorage<Subject[]>(STORAGE_KEYS.IMPORTED, []));
      setActionPlans(readStorage<ActionPlanItem[]>(STORAGE_KEYS.ACTIONS, []));
      if (googleFormConfig) {
        void syncGoogleFormNow(googleFormConfig);
      } else {
        setLastSyncStamp(formatSyncTimestamp());
      }
    }, settings.autoSyncSeconds * 1000);

    return () => {
      window.removeEventListener('storage', handleStorageSync);
      window.clearInterval(timer);
    };
  }, [settings.autoSyncSeconds, googleFormConfig, syncGoogleFormNow]);

  useEffect(() => {
    try {
      const { geminiApiKey, ...persisted } = settings;
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(persisted));
      if (geminiApiKey) {
        sessionStorage.setItem(STORAGE_KEYS.GEMINI_KEY, geminiApiKey);
      } else {
        sessionStorage.removeItem(STORAGE_KEYS.GEMINI_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.IMPORTED, JSON.stringify(importedSubjects));
      localStorage.setItem(STORAGE_KEYS.GOOGLE_FORM_SUBJECTS, JSON.stringify(googleFormSubjects));
      if (googleFormConfig) {
        localStorage.setItem(STORAGE_KEYS.GOOGLE_FORM_LINK, JSON.stringify(googleFormConfig));
      } else {
        localStorage.removeItem(STORAGE_KEYS.GOOGLE_FORM_LINK);
      }
      localStorage.setItem(STORAGE_KEYS.ACTIONS, JSON.stringify(actionPlans));
      localStorage.setItem(STORAGE_KEYS.SUBJECT_OVERRIDES, JSON.stringify(subjectOverrides));
    } catch {
      // Ignore storage quota errors
    }
  }, [importedSubjects, googleFormSubjects, googleFormConfig, actionPlans, subjectOverrides]);

  const notify = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    setLastSyncStamp(formatSyncTimestamp());
  };

  const toggleLanguage = () => {
    const nextLang: Language = lang === 'ar' ? 'en' : 'ar';
    updateSettings({ language: nextLang });
  };

  const addActionPlan: SurveyContextValue['addActionPlan'] = ({
    subjectId,
    title,
    owner,
    priority,
    source,
  }) => {
    const newItem: ActionPlanItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      subjectId,
      title,
      owner,
      priority,
      status: 'pending',
      source,
      createdAt: formatCurrentTime(),
    };
    setActionPlans((prev) => [newItem, ...prev]);
    setLastSyncStamp(formatSyncTimestamp());
  };

  const cycleActionStatus = (actionId: string) => {
    const order: Record<ActionStatus, ActionStatus> = {
      pending: 'in_progress',
      in_progress: 'done',
      done: 'pending',
    };
    setActionPlans((prev) =>
      prev.map((item) =>
        item.id === actionId ? { ...item, status: order[item.status] } : item
      )
    );
    setLastSyncStamp(formatSyncTimestamp());
  };

  const deleteActionPlan = (actionId: string) => {
    setActionPlans((prev) => prev.filter((item) => item.id !== actionId));
    setLastSyncStamp(formatSyncTimestamp());
  };

  const importSubjects = (incoming: Subject[]) => {
    setImportedSubjects((prev) => replaceSubjectsById(prev, incoming));
    const first = incoming[0];
    if (first) {
      setFilters((prev) => ({
        ...prev,
        college: first.college,
        level: first.level,
        onlyAlerted: false,
        search: '',
      }));
    }
    setLastSyncStamp(formatSyncTimestamp());
    notify(
      lang === 'en'
        ? `Imported and analyzed ${incoming.length} course(s) automatically.`
        : `تم استيراد ${incoming.length} مقرر بنجاح وتحليلها تلقائيًا.`
    );
  };

  const clearImportedSubjects = () => {
    setImportedSubjects([]);
    setLastSyncStamp(formatSyncTimestamp());
    notify(
      lang === 'en'
        ? 'Cleared imported files and restored baseline data.'
        : 'تمت إزالة الملفات المستوردة والعودة للبيانات الأساسية.'
    );
  };

  const connectGoogleForm = (config: GoogleFormLinkConfig, subjects: Subject[]) => {
    const stamp = formatSyncTimestamp();
    setGoogleFormConfig({ ...config, lastSyncedAt: stamp });
    setGoogleFormSubjects(subjects);
    const first = subjects[0];
    if (first) {
      setFilters((prev) => ({
        ...prev,
        college: first.college,
        level: first.level,
        onlyAlerted: false,
        search: '',
      }));
    }
    setLastSyncStamp(stamp);
    notify(
      lang === 'en'
        ? `Connected live to Google Forms (${subjects.length} course(s)).`
        : `تم ربط Google Forms بنجاح (${subjects.length} مقرر) وتفعيل المزامنة التلقائية.`
    );
  };

  const disconnectGoogleForm = () => {
    setGoogleFormConfig(null);
    setGoogleFormSubjects([]);
    setLastSyncStamp(formatSyncTimestamp());
    notify(
      lang === 'en'
        ? 'Disconnected live Google Forms link.'
        : 'تم فصل الربط المباشر بـ Google Forms.'
    );
  };

  const exportData = () => downloadDataSnapshot({
    version: 1,
    importedSubjects,
    googleFormSubjects,
    googleFormConfig,
    settings,
    actionPlans,
    subjectOverrides,
    filters,
  });

  const replaceStore = (snapshot: SurveyDataSnapshot) => {
    setImportedSubjects(snapshot.importedSubjects);
    setGoogleFormSubjects(snapshot.googleFormSubjects);
    setGoogleFormConfig(snapshot.googleFormConfig);
    setSettings({ ...DEFAULT_SETTINGS, ...snapshot.settings });
    setActionPlans(snapshot.actionPlans);
    setSubjectOverrides(snapshot.subjectOverrides);
    setFilters(snapshot.filters);
    setSyncFailure(false);
    setLastSyncStamp(formatSyncTimestamp());
    notify(lang === 'en' ? 'Store imported from JSON.' : 'تم استيراد مخزن البيانات من ملف JSON.');
  };

  const updateSubjectMeta: SurveyContextValue['updateSubjectMeta'] = (
    subjectId,
    patch
  ) => {
    setSubjectOverrides((prev) => ({ ...prev, [subjectId]: patch }));
    setLastSyncStamp(formatSyncTimestamp());
    notify(
      lang === 'en'
        ? 'Course title & instructor updated.'
        : 'تم حفظ تعديلات المقرر وأستاذ المادة.'
    );
  };

  const compareById = (a: Subject, b: Subject) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

  const sortedById = useMemo(
    () => mergeSort(allSubjects, compareById),
    [allSubjects]
  );

  const getSubjectById = useCallback(
    (id: string): Subject | undefined => {
      const idx = binarySearch(sortedById, { id } as Subject, compareById);
      return idx >= 0 ? sortedById[idx] : undefined;
    },
    [sortedById]
  );

  return (
    <SurveyContext.Provider
      value={{
        allSubjects,
        accessibleSubjects: allSubjects,
        getSubjectById,
        importedCount: importedSubjects.length + googleFormSubjects.length,
        googleFormConfig,
        filters,
        setFilters,
        isDemoData,
        syncFailure,
        settings,
        updateSettings,
        lang,
        t,
        toggleLanguage,
        actionPlans,
        addActionPlan,
        cycleActionStatus,
        deleteActionPlan,
        importSubjects,
        clearImportedSubjects,
        connectGoogleForm,
        disconnectGoogleForm,
        exportData,
        replaceStore,
        updateSubjectMeta,
        lastSyncStamp,
        toastMessage,
        notify,
      }}
    >
      {children}
    </SurveyContext.Provider>
  );
}

export function useSurvey(): SurveyContextValue {
  const ctx = useContext(SurveyContext);
  if (!ctx) {
    throw new Error('useSurvey must be used inside SurveyProvider');
  }
  return ctx;
}
