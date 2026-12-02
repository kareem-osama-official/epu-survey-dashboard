import { topK } from '@/algorithms';
import { tCourseName, tInstructorName, tSectionName } from '@/i18n/dataTranslations';
import type { Language, Subject } from '@/types/survey';
import { formatScore } from '@/utils/formatters';
import { getCollegeName } from '@/utils/surveyHelpers';
import { generateUniversityExecutiveInsights } from './analyticsEngine';

interface GeminiCandidate {
  content?: {
    parts?: Array<{ text?: string }>;
  };
}

interface GeminiResponse {
  candidates?: GeminiCandidate[];
  error?: { message?: string };
}

function buildCompactSurveyContext(
  subjects: Subject[],
  threshold: number,
  lang: Language
): string {
  const insights = generateUniversityExecutiveInsights(subjects, threshold, lang);

  const compactSubjects = subjects.slice(0, 32).map((s) => {
    const weakest = topK(s.sections, 1, (a, b) => a.mean - b.mean)[0];
    return {
      name: tCourseName(s.name, lang),
      college: getCollegeName(s.college, lang),
      instructor: tInstructorName(s.instructor, lang),
      mean: Number(formatScore(s.mean)),
      respondents: s.respondents,
      enrolled: s.enrolled,
      weakestSection: weakest ? tSectionName(weakest.id, weakest.name, lang) : undefined,
    };
  });

  return JSON.stringify({
    threshold,
    totalSubjects: subjects.length,
    overallMean: Number(formatScore(insights.overallMean)),
    alertedCount: insights.alertedCount,
    weakestSystemicSection: insights.weakestSystemicSection?.name,
    topTopics: insights.topTopics.slice(0, 4).map((t) => ({
      topic: t.label,
      negativeCount: t.negativeCount,
      totalCount: t.totalCount,
    })),
    subjectsSample: compactSubjects,
  });
}

export async function askGeminiAboutSurveys(
  apiKey: string,
  question: string,
  subjects: Subject[],
  threshold: number,
  lang: Language = 'ar'
): Promise<string> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      lang === 'en' ? 'No Gemini API key entered.' : 'لم يتم إدخال مفتاح Gemini API.'
    );
  }

  const contextJson = buildCompactSurveyContext(subjects, threshold, lang);

  const systemPrompt =
    lang === 'en'
      ? [
          'You are an Academic Quality Assurance Advisor at East Port Said National University.',
          'Answer concisely and professionally in English using ONLY the verified metrics in the JSON context below.',
          `Anonymized course metrics: ${contextJson}`,
        ].join('\n')
      : [
          'أنت مستشار ضمان جودة أكاديمي في جامعة شرق بورسعيد الأهلية.',
          'أجب باللغة العربية بأسلوب مهني واضح ومختصر ومبني فقط على الأرقام الموجودة في السياق التالي دون اختلاق أرقام.',
          `البيانات الإحصائية المجهولة للمقررات: ${contextJson}`,
        ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    trimmedKey
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${systemPrompt}\n\n${
                lang === 'en' ? 'User Question' : 'سؤال المستخدم'
              }: ${question}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 700,
      },
    }),
  });

  const data = (await response.json()) as GeminiResponse;

  if (!response.ok || data.error) {
    throw new Error(
      data.error?.message || `Gemini API Error (${response.status})`
    );
  }

  const answer = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!answer) {
    throw new Error(
      lang === 'en' ? 'Model returned an empty response.' : 'لم يُرجع النموذج نصًا صالحًا.'
    );
  }

  return answer;
}
