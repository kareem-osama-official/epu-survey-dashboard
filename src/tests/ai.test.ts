import { afterEach, describe, expect, it, vi } from 'vitest';
import { askPythonAboutSurveys } from '@/ai/pythonAiClient';
import { DEMO_SUBJECTS } from '@/data/mockSubjects';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('واجهة محرك الذكاء المحلي ببايثون', () => {
  it('ترسل أسئلة المساعد إلى خدمة Python المحلية دون اتصال خارجي', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ answer: 'الإجابة المحلية' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const answer = await askPythonAboutSurveys(
      'ما أضعف مقرر؟',
      DEMO_SUBJECTS,
      3.5,
      'ar'
    );

    expect(answer).toBe('الإجابة المحلية');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/ai/answer');
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      question: 'ما أضعف مقرر؟',
      threshold: 3.5,
      lang: 'ar',
    });
  });

  it('يعرض بوضوح أن خدمة Python يجب أن تكون قيد التشغيل', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

    await expect(
      askPythonAboutSurveys('ملخص', DEMO_SUBJECTS, 3.5, 'ar')
    ).rejects.toThrow('python -m ai_service.server');
  });

  it('يعرض تعليمات تشغيل الخدمة عندما يعيد خادم التطوير ردًا فارغًا', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 500 })));

    await expect(
      askPythonAboutSurveys('ملخص', DEMO_SUBJECTS, 3.5, 'ar')
    ).rejects.toThrow('محرك Python المحلي غير متاح');
  });
});
