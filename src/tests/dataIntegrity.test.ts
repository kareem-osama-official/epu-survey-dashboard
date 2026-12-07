import { describe, expect, it } from 'vitest';
import { answerQuestionLocally } from '@/ai/analyticsEngine';
import { DEMO_SUBJECTS } from '@/data/mockSubjects';
import { replaceSubjectsById } from '@/context/SurveyContext';
import { calcParticipationRate, formatParticipationRate } from '@/utils/formatters';
import { getSampleReliability, calculateZScore } from '@/utils/statistics';
import { parseSurveyRows } from '@/utils/surveyImporter';

const defaults = {
  college: 'cs',
  level: 0,
  subjectName: 'Fallback course',
  instructor: 'Fallback instructor',
  enrolled: 30,
};

describe('survey data integrity regressions', () => {
  it('matches the longest metadata alias so instructor names do not become course names', () => {
    const parsed = parseSurveyRows(
      [{ الماده: 'تحليل البيانات', 'أستاذ المادة': 'د. أسماء', 'تقييم التدريس': 4 }],
      defaults
    );
    expect(parsed.subjects[0]?.name).toBe('تحليل البيانات');
    expect(parsed.subjects[0]?.instructor).toBe('د. أسماء');
  });

  it('keeps unknown enrollment null and uses the same ID for file and Sheets imports', () => {
    const rows = [{ Course: 'Data Structures', 'Teaching quality': 4 }];
    const fileImport = parseSurveyRows(rows, defaults, 'imported').subjects[0];
    const sheetsImport = parseSurveyRows(rows, defaults, 'google_form').subjects[0];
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

  it('reports the calculated peer Z-Score for a matched course', () => {
    const subject = DEMO_SUBJECTS.find((item) => item.id === 's4')!;
    const peers = DEMO_SUBJECTS.filter(
      (item) => item.college === subject.college && item.level === subject.level
    );
    const expected = calculateZScore(subject.mean, peers.map((item) => item.mean)).toFixed(2);
    const answer = answerQuestionLocally(subject.name, peers, 3.5, 'en');
    expect(answer).toContain(`Peer Z-Score: **${expected}**`);
  });
});
