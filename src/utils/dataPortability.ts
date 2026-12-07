import type { ActionPlanItem, AppSettings, FilterState, GoogleFormLinkConfig, Subject } from '@/types/survey';

export interface SurveyDataSnapshot {
  version: 1;
  importedSubjects: Subject[];
  googleFormSubjects: Subject[];
  googleFormConfig: GoogleFormLinkConfig | null;
  settings: AppSettings;
  actionPlans: ActionPlanItem[];
  subjectOverrides: Record<string, { name: string; instructor: string; enrolled: number | null }>;
  filters: FilterState;
}

export function downloadDataSnapshot(snapshot: SurveyDataSnapshot): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `epu-survey-data-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function parseDataSnapshot(text: string): SurveyDataSnapshot {
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || (parsed as { version?: unknown }).version !== 1) {
    throw new Error('Invalid survey data export file.');
  }
  const data = parsed as Partial<SurveyDataSnapshot>;
  if (!Array.isArray(data.importedSubjects) || !Array.isArray(data.googleFormSubjects) ||
      !Array.isArray(data.actionPlans) || !data.settings || !data.filters ||
      !data.subjectOverrides || typeof data.subjectOverrides !== 'object') {
    throw new Error('Survey data export is missing required store fields.');
  }
  return data as SurveyDataSnapshot;
}
