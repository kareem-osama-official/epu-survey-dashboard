import {
  parseSurveyRows,
  parseSurveyWorkbook,
  type ImportDefaults,
  type ImportPreviewResult,
} from './surveyImporter';

/**
 * تحويل أي رابط مشاركة لجدول Google Sheets إلى رابط تصدير CSV مباشر:
 * يدعم:
 * 1) روابط النشر على الويب (.../pub?output=csv)
 * 2) روابط الجدول العادية (https://docs.google.com/spreadsheets/d/ID/edit?gid=0)
 * 3) روابط Google Apps Script JSON (https://script.google.com/macros/s/.../exec)
 */
export function normalizeGoogleSheetFetchUrl(rawUrl: string): {
  fetchUrl: string;
  mode: 'csv' | 'apps_script_json';
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('الرجاء إدخال رابط جدول بيانات Google Sheets.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('صيغة الرابط غير صالحة. تأكد من نسخه بالكامل.');
  }

  if (parsed.hostname.includes('script.google.com')) {
    return { fetchUrl: parsed.toString(), mode: 'apps_script_json' };
  }

  if (
    parsed.hostname.includes('docs.google.com') &&
    parsed.pathname.includes('/spreadsheets/d/')
  ) {
    // رابط منشور بالفعل بصيغة CSV
    if (parsed.pathname.includes('/d/e/') && parsed.searchParams.get('output') === 'csv') {
      return { fetchUrl: parsed.toString(), mode: 'csv' };
    }

    // استخراج معرف الجدول (Spreadsheet ID) والـ gid
    const match = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    const sheetId = match?.[1];
    if (sheetId) {
      const gid = parsed.searchParams.get('gid') ?? '0';
      return {
        fetchUrl: `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${encodeURIComponent(
          gid
        )}`,
        mode: 'csv',
      };
    }
  }

  return { fetchUrl: parsed.toString(), mode: 'csv' };
}

/** جلب وتحليل الردود الحية من Google Forms / Google Sheets */
export async function fetchGoogleFormResponses(
  rawUrl: string,
  defaults: ImportDefaults
): Promise<ImportPreviewResult> {
  const { fetchUrl, mode } = normalizeGoogleSheetFetchUrl(rawUrl);

  const response = await fetch(fetchUrl, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(
      `تعذر جلب البيانات (${response.status}). تأكد أن جدول Google Sheets منشور للويب بصيغة CSV أو مشارك للقراءة العامة.`
    );
  }

  if (mode === 'apps_script_json') {
    const json = (await response.json()) as unknown;
    const rows = Array.isArray(json)
      ? (json as Record<string, unknown>[])
      : Array.isArray((json as { rows?: unknown })?.rows)
        ? ((json as { rows: Record<string, unknown>[] }).rows)
        : [];
    return parseSurveyRows(rows, defaults, 'google_form');
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('text/html')) {
    throw new Error(
      'الرابط أرجع صفحة تسجيل دخول HTML بدل بيانات CSV. تأكد من اختيار "Publish to web -> CSV" أو مشاركة الجدول للعموم.'
    );
  }

  const buffer = await response.arrayBuffer();
  return parseSurveyWorkbook(buffer, defaults, 'google_form');
}
