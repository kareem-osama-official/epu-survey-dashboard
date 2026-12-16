import { afterEach, describe, expect, it, vi } from 'vitest';
import { askPythonAboutSurveys } from '@/ai/pythonAiClient';
import { DEMO_SUBJECTS } from '@/data/mockSubjects';
import { replaceSubjectsById } from '@/context/SurveyContext';
import { calcParticipationRate, formatParticipationRate } from '@/utils/formatters';
import { getSampleReliability } from '@/utils/statistics';
import { parseSurveyRows } from '@/utils/surveyImporter';

const defaults = {
  college: 'cs',
  level: 0,
  subjectName: 'Fallback course',
  instructor: 'Fallback instructor',
  enrolled: 30,
};

describe('survey data integrity regressions', () => {
  it('matches the longest metadata alias so instructor names do not become course names', async () => {
    const parsed = await parseSurveyRows(
      [{ الماده: 'تحليل البيانات', 'أستاذ المادة': 'د. أسماء', 'تقييم التدريس': 4 }],
      defaults
    );
    expect(parsed.subjects[0]?.name).toBe('تحليل البيانات');
    expect(parsed.subjects[0]?.instructor).toBe('د. أسماء');
  });

  it('keeps unknown enrollment null and uses the same ID for file and Sheets imports', async () => {
    const rows = [{ Course: 'Data Structures', 'Teaching quality': 4 }];
    const fileImport = (await parseSurveyRows(rows, defaults, 'imported')).subjects[0];
    const sheetsImport = (await parseSurveyRows(rows, defaults, 'google_form')).subjects[0];
    expect(fileImport?.enrolled).toBeNull();
    expect(fileImport?.id).toBe(sheetsImport?.id);
  });

  it('replaces an imported subject with the same ID and retains other subjects', () => {
    const old = DEMO_SUBJECTS[0]!;
    const refreshed = { ...old, mean: 4.2 };
    const other = DEMO_SUBJECTS[1]!;
    const result = replaceSubjectsById([old, other], [refreshed]);
    expect(result).toHaveLength(2);
    expect(result.find((item) => item.id === old.id)?.mean).toBe(4.2);
  });

  it('shows an em dash and unknown reliability when enrollment is missing', () => {
    expect(calcParticipationRate(12, null)).toBeNull();
    expect(formatParticipationRate(12, null)).toBe('—');
    expect(getSampleReliability(12, null).level).toBe('unknown');
    expect(getSampleReliability(12, null).label).not.toContain('منخفض');
  });

  it('asks the Python assistant for course analysis', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ answer: 'Python course result' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    ));
    const subject = DEMO_SUBJECTS.find((item) => item.id === 's4')!;
    const answer = await askPythonAboutSurveys(subject.name, [subject], 3.5, 'en');
    expect(answer).toBe('Python course result');
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});
