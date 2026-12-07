import logoUrl from '@/assets/university-logo.jpg';
import { generateUniversityExecutiveInsights } from '@/ai/analyticsEngine';
import { COLLEGES } from '@/data/constants';
import {
  tCommentText,
  tCourseName,
  tInstructorName,
  tQuestionText,
  tSectionName,
} from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import type {
  ActionPlanItem,
  Language,
  Subject,
  SubjectAiReport,
  SubjectPeerStats,
} from '@/types/survey';
import { calcParticipationRate, formatDelta, formatScore } from './formatters';
import {
  calculatePolarizationIndex,
  calculateSubjectStdDev,
  calculateTrendDelta,
  getSampleReliability,
} from './statistics';
import {
  getCollegeLevelMatrix,
  getCollegeName,
  getGradeLabel,
  getSystemicSectionStats,
} from './surveyHelpers';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function createReportContainer(lang: Language): HTMLDivElement {
  const host = document.createElement('div');
  host.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  host.setAttribute('lang', lang);
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = '794px';
  host.style.background = '#ffffff';
  host.style.color = '#111827';
  host.style.fontFamily =
    lang === 'ar'
      ? "'Cairo', 'Segoe UI', Tahoma, sans-serif"
      : "'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif";
  host.style.padding = '0';
  host.style.margin = '0';
  host.style.zIndex = '-1';
  document.body.appendChild(host);
  return host;
}

/**
 * تقطيع وتصدير كل `.pdf-block` كصورة عالية الدقة إلى صفحات A4 داخل jsPDF
 * بدون فتح نافذة الطباعة وبدون قصّ الأسطر بين الصفحات
 */
async function renderBlocksToPdf(
  container: HTMLElement,
  fileName: string
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const blocks = Array.from(container.querySelectorAll<HTMLElement>('.pdf-block'));
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginX = 12;
  const marginY = 12;
  const contentWidthMm = pageWidthMm - marginX * 2;
  const maxContentY = pageHeightMm - marginY;

  let cursorY = marginY;

  for (const block of blocks) {
    const canvas = await html2canvas(block, {
      scale: 1.75,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const imgWidthMm = contentWidthMm;
    const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

    if (cursorY + imgHeightMm > maxContentY && cursorY > marginY + 1) {
      pdf.addPage();
      cursorY = marginY;
    }

    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', marginX, cursorY, imgWidthMm, imgHeightMm, undefined, 'FAST');
    cursorY += imgHeightMm + 4;
  }

  pdf.save(`${fileName}.pdf`);
}

function buildHeaderHtml(title: string, subtitle: string, lang: Language): string {
  const uniName =
    lang === 'en'
      ? 'EAST PORT SAID NATIONAL UNIVERSITY'
      : 'جامعة شرق بورسعيد الأهلية';
  const unitName =
    lang === 'en'
      ? 'Academic Quality Assurance & Evaluation Unit'
      : 'وحدة ضمان الجودة وتقييم المقررات';
  const dateLabel = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'ar-EG');

  return `
    <div class="pdf-block" style="background:linear-gradient(135deg,#0b2a55,#1456a8);color:#fff;border-radius:14px;padding:18px 22px;display:flex;align-items:center;justify-content:space-between;gap:16px;">
      <div style="display:flex;align-items:center;gap:14px;">
        <img src="${logoUrl}" style="width:62px;height:62px;border-radius:50%;background:#fff;padding:2px;object-fit:cover;border:2px solid rgba(255,255,255,0.45);" />
        <div>
          <div style="font-size:12px;color:#bcd2f0;font-weight:600;">${escapeHtml(unitName)}</div>
          <div style="font-size:18px;font-weight:700;margin-top:2px;">${escapeHtml(uniName)}</div>
          <div style="font-size:15px;font-weight:700;margin-top:4px;color:#fff;">${escapeHtml(title)}</div>
          <div style="font-size:12px;color:#dbeafe;margin-top:2px;">${escapeHtml(subtitle)}</div>
        </div>
      </div>
      <div style="text-align:center;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.25);border-radius:10px;padding:8px 12px;font-size:11px;white-space:nowrap;">
        <div>${lang === 'en' ? 'Report Date' : 'تاريخ التقرير'}</div>
        <strong style="font-size:12px;">${escapeHtml(dateLabel)}</strong>
      </div>
    </div>
  `;
}

/** تصدير ملف PDF مباشر لتحليل مقرر دراسي واحد بدون فتح نافذة الطباعة */
export async function exportSubjectToPdf(
  subject: Subject,
  peerStats: SubjectPeerStats,
  aiReport: SubjectAiReport,
  actionPlans: ActionPlanItem[],
  threshold: number,
  lang: Language
): Promise<void> {
  const host = createReportContainer(lang);
  try {
    const isEn = lang === 'en';
    const courseTitle = tCourseName(subject.name, lang);
    const colTitle = getCollegeName(subject.college, lang);
    const levelTitle = LEVELS_BY_LANG[lang][subject.level] ?? '';
    const instructorTitle = tInstructorName(subject.instructor, lang);
    const stdDev = calculateSubjectStdDev(subject);
    const polarization = calculatePolarizationIndex(stdDev);
    const reliability = getSampleReliability(subject.respondents, subject.enrolled, lang);
    const trendDelta = calculateTrendDelta(subject.termHistory);
    const isFlagged = subject.mean < threshold;

    const kpiItems = [
      {
        label: isEn ? 'Overall Mean' : 'المتوسط العام',
        value: `${formatScore(subject.mean)} / 5`,
        sub: getGradeLabel(subject.mean, threshold, lang),
        bad: isFlagged,
      },
      {
        label: isEn ? 'Level Rank' : 'الترتيب بالمستوى',
        value: `${peerStats.rank} / ${peerStats.peers.length}`,
        sub: `Z = ${formatDelta(peerStats.zScore)}`,
        bad: false,
      },
      {
        label: isEn ? 'Turnout' : 'نسبة المشاركة',
        value: calcParticipationRate(subject.respondents, subject.enrolled) === null
          ? '—'
          : `${calcParticipationRate(subject.respondents, subject.enrolled)}%`,
        sub: `${subject.respondents} / ${subject.enrolled ?? '—'} (${reliability.label})`,
        bad: reliability.level === 'low',
      },
      {
        label: isEn ? 'Polarization (σ)' : 'التباين والانحراف (σ)',
        value: formatScore(stdDev),
        sub: `${isEn ? 'Index' : 'مؤشر'}: ${polarization}% | ${isEn ? 'Trend' : 'الاتجاه'}: ${formatDelta(trendDelta)}`,
        bad: polarization >= 55,
      },
    ];

    const kpiBlock = `
      <div class="pdf-block" style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
        ${kpiItems
          .map(
            (k) => `
          <div style="border:1px solid ${k.bad ? '#f0b4ba' : '#dbe4f0'};background:${k.bad ? '#fff5f6' : '#f8fafc'};border-radius:10px;padding:12px;">
            <div style="font-size:11px;color:#5b6678;font-weight:600;">${escapeHtml(k.label)}</div>
            <div style="font-size:20px;font-weight:700;color:${k.bad ? '#b4232f' : '#0b2a55'};margin:4px 0;">${escapeHtml(k.value)}</div>
            <div style="font-size:11px;color:#5b6678;">${escapeHtml(k.sub)}</div>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    const aiBlock = `
      <div class="pdf-block" style="border:1px solid #bfdbfe;background:#f0f6ff;border-radius:12px;padding:14px 16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong style="font-size:14px;color:#0b2a55;">${isEn ? 'AI Quality Diagnostics' : 'التشخيص الذكي للمقرر (AI)'}</strong>
          <span style="background:${aiReport.riskTier === 'high' ? '#fde8ea' : '#e7f0fb'};color:${aiReport.riskTier === 'high' ? '#b4232f' : '#1456a8'};padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;">
            ${isEn ? 'Risk' : 'المخاطرة'}: ${escapeHtml(aiReport.riskLabel)} (${aiReport.riskScore}/100)
          </span>
        </div>
        <p style="margin:0 0 10px;font-size:12.5px;line-height:1.65;color:#111827;">${escapeHtml(aiReport.executiveSummary)}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:11.5px;">
          <div style="background:#fff;border:1px solid #dbe4f0;border-radius:8px;padding:10px;">
            <strong style="color:#166534;">${isEn ? 'Strengths' : 'نقاط القوة'}</strong>
            <ul style="margin:6px 0 0;padding-inline-start:16px;">
              ${aiReport.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
            </ul>
          </div>
          <div style="background:#fff;border:1px solid #dbe4f0;border-radius:8px;padding:10px;">
            <strong style="color:#b4232f;">${isEn ? 'Root Causes & Gaps' : 'الأسباب الجذرية والفجوات'}</strong>
            <ul style="margin:6px 0 0;padding-inline-start:16px;">
              ${aiReport.rootCauses.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;

    const sectionsBlock = `
      <div class="pdf-block" style="border:1px solid #dbe4f0;border-radius:12px;padding:14px 16px;">
        <strong style="font-size:14px;color:#0b2a55;display:block;margin-bottom:10px;">${isEn ? 'Section Averages vs Threshold' : 'متوسط المحاور مقابل حد التنبيه'} (${threshold.toFixed(2)})</strong>
        ${subject.sections
          .map((sec) => {
            const bad = sec.mean < threshold;
            const pct = Math.min(100, (sec.mean / 5) * 100);
            return `
              <div style="margin-bottom:9px;">
                <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:4px;">
                  <span>${escapeHtml(tSectionName(sec.id, sec.name, lang))}</span>
                  <span style="color:${bad ? '#b4232f' : '#0b2a55'};">${formatScore(sec.mean)} / 5</span>
                </div>
                <div style="height:10px;background:#edf1f7;border-radius:5px;overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:${bad ? '#d92d3a' : '#1456a8'};"></div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    // تقسيم الأسئلة إلى مجموعات من 8 صفوف لتفادي قطع الجدول عبر الصفحات
    const flatQuestions = subject.sections.flatMap((sec) =>
      sec.questions.map((q) => ({
        section: tSectionName(sec.id, sec.name, lang),
        text: tQuestionText(q.text, lang),
        mean: q.mean,
        counts: q.counts,
      }))
    );

    const questionBlocks: string[] = [];
    for (let i = 0; i < flatQuestions.length; i += 8) {
      const chunk = flatQuestions.slice(i, i + 8);
      questionBlocks.push(`
        <div class="pdf-block" style="border:1px solid #dbe4f0;border-radius:12px;padding:12px 14px;">
          ${
            i === 0
              ? `<strong style="font-size:14px;color:#0b2a55;display:block;margin-bottom:8px;">${isEn ? 'Item-Level Likert Breakdown' : 'التحليل التفصيلي لأسئلة الاستبيان'}</strong>`
              : `<div style="font-size:11px;color:#5b6678;margin-bottom:6px;">${isEn ? 'Items (Continued)' : 'تابع الأسئلة التقييمية'}</div>`
          }
          <table style="width:100%;border-collapse:collapse;font-size:11px;">
            <thead>
              <tr style="background:#0b2a55;color:#fff;">
                <th style="padding:7px;text-align:start;">${isEn ? 'Dimension' : 'المحور'}</th>
                <th style="padding:7px;text-align:start;">${isEn ? 'Question' : 'السؤال'}</th>
                <th style="padding:7px;text-align:center;">${isEn ? 'Mean' : 'المتوسط'}</th>
                <th style="padding:7px;text-align:center;">5..1</th>
              </tr>
            </thead>
            <tbody>
              ${chunk
                .map(
                  (q, rIdx) => `
                <tr style="background:${rIdx % 2 === 1 ? '#f8fafc' : '#fff'};border-bottom:1px solid #e2e8f0;">
                  <td style="padding:6px 7px;font-weight:600;color:#1456a8;">${escapeHtml(q.section)}</td>
                  <td style="padding:6px 7px;">${escapeHtml(q.text)}</td>
                  <td style="padding:6px 7px;text-align:center;font-weight:700;color:${q.mean < threshold ? '#b4232f' : '#0b2a55'};">${formatScore(q.mean)}</td>
                  <td style="padding:6px 7px;text-align:center;color:#5b6678;direction:ltr;">${q.counts.join(' / ')}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `);
    }

    const subjectActions = actionPlans.filter((a) => a.subjectId === subject.id);
    const commentsAndActionsBlock = `
      <div class="pdf-block" style="border:1px solid #dbe4f0;border-radius:12px;padding:14px 16px;">
        <strong style="font-size:13.5px;color:#0b2a55;display:block;margin-bottom:8px;">${isEn ? 'Key Student Comments' : 'أبرز تعليقات الطلاب'}</strong>
        <ul style="margin:0 0 12px;padding-inline-start:18px;font-size:11.5px;display:grid;gap:4px;">
          ${subject.comments
            .slice(0, 6)
            .map(
              (c) =>
                `<li style="color:${c.tone === 'neg' ? '#b4232f' : c.tone === 'pos' ? '#1456a8' : '#334155'};">${escapeHtml(
                  tCommentText(c.text, lang)
                )}</li>`
            )
            .join('')}
        </ul>
        <strong style="font-size:13.5px;color:#0b2a55;display:block;margin-bottom:6px;">${isEn ? 'Corrective Action Plan' : 'خطة التحسين والمتابعة'}</strong>
        ${
          subjectActions.length > 0
            ? `<ul style="margin:0;padding-inline-start:18px;font-size:11.5px;display:grid;gap:4px;">
                ${subjectActions
                  .map(
                    (a) =>
                      `<li><b>${escapeHtml(a.title)}</b> — ${escapeHtml(a.owner)}</li>`
                  )
                  .join('')}
              </ul>`
            : `<ul style="margin:0;padding-inline-start:18px;font-size:11.5px;display:grid;gap:4px;">
                ${aiReport.recommendedActions
                  .map(
                    (r) =>
                      `<li><b>${escapeHtml(r.title)}</b> — ${escapeHtml(r.owner)}</li>`
                  )
                  .join('')}
              </ul>`
        }
      </div>
    `;

    host.innerHTML = [
      buildHeaderHtml(
        `${courseTitle} — ${instructorTitle}`,
        `${colTitle} · ${levelTitle}`,
        lang
      ),
      kpiBlock,
      aiBlock,
      sectionsBlock,
      ...questionBlocks,
      commentsAndActionsBlock,
    ].join('');

    await renderBlocksToPdf(host, `EPU_Course_Report_${subject.id}`);
  } finally {
    host.remove();
  }
}

/** تصدير ملف PDF تنفيذي شامل على مستوى الجامعة / الكليات */
export async function exportExecutiveOverviewToPdf(
  subjects: Subject[],
  threshold: number,
  lang: Language
): Promise<void> {
  const host = createReportContainer(lang);
  try {
    const isEn = lang === 'en';
    const insights = generateUniversityExecutiveInsights(subjects, threshold, lang);
    const matrix = getCollegeLevelMatrix(subjects, threshold);
    const systemicSections = getSystemicSectionStats(subjects, threshold);
    const levels = LEVELS_BY_LANG[lang];

    const summaryBlock = `
      <div class="pdf-block" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
        <div style="border:1px solid #dbe4f0;background:#f8fafc;border-radius:10px;padding:12px;">
          <div style="font-size:11px;color:#5b6678;">${isEn ? 'Overall Mean' : 'المتوسط العام'}</div>
          <div style="font-size:22px;font-weight:700;color:#0b2a55;">${formatScore(insights.overallMean)} / 5</div>
          <div style="font-size:11px;color:#5b6678;">${subjects.length} ${isEn ? 'courses' : 'مقرر'}</div>
        </div>
        <div style="border:1px solid #dbe4f0;background:#f8fafc;border-radius:10px;padding:12px;">
          <div style="font-size:11px;color:#5b6678;">${isEn ? 'Total Responses' : 'إجمالي الردود'}</div>
          <div style="font-size:22px;font-weight:700;color:#0b2a55;">${insights.totalRespondents}</div>
          <div style="font-size:11px;color:#5b6678;">${isEn ? 'Threshold' : 'حد التنبيه'}: ${threshold.toFixed(2)}</div>
        </div>
        <div style="border:1px solid #f0b4ba;background:#fff5f6;border-radius:10px;padding:12px;">
          <div style="font-size:11px;color:#5b6678;">${isEn ? 'Flagged Courses' : 'مقررات تحت الحد'}</div>
          <div style="font-size:22px;font-weight:700;color:#b4232f;">${insights.alertedCount}</div>
          <div style="font-size:11px;color:#5b6678;">${insights.weakestSystemicSection?.name ?? '—'}</div>
        </div>
      </div>
    `;

    const heatmapBlock = `
      <div class="pdf-block" style="border:1px solid #dbe4f0;border-radius:12px;padding:14px 16px;">
        <strong style="font-size:14px;color:#0b2a55;display:block;margin-bottom:10px;">${isEn ? '5-Faculty × Academic Year Heatmap' : 'الخريطة الحرارية للكليات الخمس وسنوات الدراسة'}</strong>
        <table style="width:100%;border-collapse:separate;border-spacing:4px;font-size:11px;">
          <thead>
            <tr style="background:#0b2a55;color:#fff;">
              <th style="padding:7px;text-align:start;">${isEn ? 'Faculty' : 'الكلية'}</th>
              ${levels.map((l) => `<th style="padding:7px;text-align:center;">${escapeHtml(l)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${COLLEGES.map(
              (col) => `
              <tr>
                <td style="padding:7px;font-weight:700;background:#f8fafc;">${escapeHtml(isEn ? col.nameEn : col.name)}</td>
                ${levels
                  .map((_, lvlIdx) => {
                    const cell = matrix.find(
                      (m) => m.collegeId === col.id && m.levelIndex === lvlIdx
                    );
                    if (!cell || !cell.isApplicable) {
                      return `<td style="padding:7px;text-align:center;background:#f1f5f9;color:#94a3b8;">—</td>`;
                    }
                    const bad = cell.mean < threshold;
                    const great = cell.mean >= 4.2;
                    return `<td style="padding:7px;text-align:center;font-weight:700;border-radius:6px;background:${
                      bad ? '#fde8ea' : great ? '#dcfce7' : '#e7f0fb'
                    };color:${bad ? '#b4232f' : great ? '#166534' : '#1456a8'};">${formatScore(
                      cell.mean
                    )}</td>`;
                  })
                  .join('')}
              </tr>
            `
            ).join('')}
          </tbody>
        </table>
      </div>
    `;

    const insightsAndPriorityBlock = `
      <div class="pdf-block" style="border:1px solid #dbe4f0;border-radius:12px;padding:14px 16px;">
        <strong style="font-size:14px;color:#0b2a55;display:block;margin-bottom:8px;">${isEn ? 'Systemic Dimensions & Priority Queue' : 'أداء المحاور وقائمة الأولوية العاجلة'}</strong>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:11.5px;">
          <div>
            ${systemicSections
              .map(
                (sec) => `
              <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #e2e8f0;">
                <span>${escapeHtml(tSectionName(sec.id, sec.name, lang))}</span>
                <b style="color:${sec.mean < threshold ? '#b4232f' : '#0b2a55'};">${formatScore(sec.mean)}</b>
              </div>
            `
              )
              .join('')}
          </div>
          <div>
            ${
              insights.prioritySubjects.length > 0
                ? insights.prioritySubjects
                    .map(
                      (s) => `
                <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #e2e8f0;">
                  <span>${escapeHtml(tCourseName(s.name, lang))} (${escapeHtml(getCollegeName(s.college, lang))})</span>
                  <b style="color:#b4232f;">${formatScore(s.mean)}</b>
                </div>
              `
                    )
                    .join('')
                : `<p style="color:#5b6678;">${isEn ? 'No courses below threshold.' : 'لا توجد مواد تحت حد التنبيه.'}</p>`
            }
          </div>
        </div>
      </div>
    `;

    host.innerHTML = [
      buildHeaderHtml(
        isEn ? 'Executive Quality Overview Report' : 'التقرير التنفيذي الشامل لضمان الجودة',
        isEn
          ? '5 Faculties · 4-Year & 5-Year Programs Analytics'
          : 'تحليل أداء الكليات الخمس وسنوات الدراسة',
        lang
      ),
      summaryBlock,
      heatmapBlock,
      insightsAndPriorityBlock,
    ].join('');

    await renderBlocksToPdf(host, 'EPU_Executive_Quality_Report');
  } finally {
    host.remove();
  }
}
