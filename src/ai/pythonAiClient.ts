import type {
  Language,
  Subject,
  SubjectAiReport,
  SubjectPeerStats,
} from '@/types/survey';

async function postJson<T>(path: string, payload: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      'تعذر الوصول إلى محرك Python المحلي. شغّل python -m ai_service.server ثم أعد المحاولة.'
    );
  }

  const body = await response.text();
  let result: (T & { error?: string }) | undefined;
  try {
    result = body ? (JSON.parse(body) as T & { error?: string }) : undefined;
  } catch {
    result = undefined;
  }

  if (!result) {
    throw new Error(
      'محرك Python المحلي غير متاح أو أعاد ردًا غير صالح. شغّل python -m ai_service.server من مجلد المشروع، ثم أعد المحاولة.'
    );
  }
  if (!response.ok) {
    throw new Error(result.error || `Local Python AI error (${response.status}).`);
  }
  return result;
}

export function analyzeSubjectWithPython(
  subject: Subject,
  peerStats: SubjectPeerStats,
  threshold: number,
  lang: Language
): Promise<SubjectAiReport> {
  return postJson('/api/ai/analyze-subject', {
    subject,
    peers: peerStats.peers,
    threshold,
    lang,
  });
}

export async function askPythonAboutSurveys(
  question: string,
  subjects: Subject[],
  threshold: number,
  lang: Language
): Promise<string> {
  const result = await postJson<{ answer: string }>('/api/ai/answer', {
    question,
    subjects,
    threshold,
    lang,
  });
  return result.answer;
}

export async function classifyCommentsWithPython<T extends { text: string }>(
  comments: T[]
): Promise<Array<T & { tone: 'pos' | 'mid' | 'neg'; topics: string[] }>> {
  if (comments.length === 0) return [];
  const result = await postJson<{
    comments: Array<T & { tone: 'pos' | 'mid' | 'neg'; topics: string[] }>;
  }>('/api/ai/classify-comments', { comments });
  return result.comments;
}
