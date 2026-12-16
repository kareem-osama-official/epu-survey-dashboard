import type ExcelJS from 'exceljs';
import { analyzeCommentsTopics } from '@/ai/commentAnalytics';
import {
  tCommentText,
  tCourseName,
  tInstructorName,
  tQuestionText,
  tSectionName,
  tTopicLabel,
} from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import type { Language, Subject } from '@/types/survey';
import { calcParticipationRate, formatScore } from './formatters';
import { calculatePolarizationIndex, calculateSubjectStdDev } from './statistics';
import { getCollegeName, getGradeLabel } from './surveyHelpers';

const COLORS = {
  navy: 'FF0B2A55',
  blue: 'FF1456A8',
  sky: 'FFE7F0FB',
  zebra: 'FFF7F9FC',
  white: 'FFFFFFFF',
  border: 'FFD7E1EE',
  ink: 'FF111827',
  muted: 'FF5B6678',
  badBg: 'FFFDE8EA',
  badText: 'FFB4232F',
  goodBg: 'FFDCFCE7',
  goodText: 'FF166534',
  warnBg: 'FFFEF3C7',
  warnText: 'FF92400E',
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: COLORS.border } },
  bottom: { style: 'thin', color: { argb: COLORS.border } },
  left: { style: 'thin', color: { argb: COLORS.border } },
  right: { style: 'thin', color: { argb: COLORS.border } },
};

function addSheetBanner(
  sheet: ExcelJS.Worksheet,
  colCount: number,
  title: string,
  subtitle: string
) {
  const lastCol = sheet.getColumn(colCount).letter;

  sheet.mergeCells(`A1:${lastCol}1`);
  const titleRow = sheet.getRow(1);
  titleRow.height = 34;
  const titleCell = sheet.getCell('A1');
  titleCell.value = title;
  titleCell.font = { name: 'Cairo', size: 14, bold: true, color: { argb: COLORS.white } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navy } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  sheet.mergeCells(`A2:${lastCol}2`);
  const subRow = sheet.getRow(2);
  subRow.height = 24;
  const subCell = sheet.getCell('A2');
  subCell.value = subtitle;
  subCell.font = { name: 'Cairo', size: 10.5, bold: true, color: { argb: COLORS.navy } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.sky } };
  subCell.alignment = { vertical: 'middle', horizontal: 'center' };

  sheet.getRow(3).height = 8;
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.height = 30;
  row.eachCell((cell) => {
    cell.font = { name: 'Cairo', size: 11, bold: true, color: { argb: COLORS.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.blue } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = THIN_BORDER;
  });
}

function triggerBlobDownload(buffer: ArrayBuffer, fileName: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * تصدير قائمة المقررات إلى ملف Excel منسق باحترافية عبر ExcelJS:
 * - ترويسة رسمية، اتجاه RTL/LTR تلقائي، تجميد العناوين، ألوان تنبيه شرطية، وعرض أعمدة مضبوط.
 */
export async function exportSubjectsToExcel(
  subjects: Subject[],
  fileName: string,
  threshold: number,
  lang: Language = 'ar'
): Promise<void> {
  const ExcelJSModule = await import('exceljs');
  const Excel = ExcelJSModule.default;
  const workbook = new Excel.Workbook();
  workbook.creator = 'East Port Said National University QA';
  workbook.created = new Date();

  const isRtl = lang === 'ar';
  const levels = LEVELS_BY_LANG[lang];
  const dateStr = new Date().toLocaleDateString(isRtl ? 'ar-EG' : 'en-US');

  // ==================== ورقة 1: ملخص المقررات ====================
  const summarySheet = workbook.addWorksheet(
    isRtl ? 'ملخص المقررات' : 'Course Summary',
    {
      views: [{ rightToLeft: isRtl, state: 'frozen', ySplit: 4 }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
    }
  );

  const summaryCols = isRtl
    ? [
        { key: 'name', header: 'المقرر الدراسي', width: 32 },
        { key: 'college', header: 'الكلية', width: 32 },
        { key: 'level', header: 'السنة الدراسية', width: 17 },
        { key: 'instructor', header: 'عضو هيئة التدريس', width: 22 },
        { key: 'mean', header: 'المتوسط (من 5)', width: 16 },
        { key: 'grade', header: 'التقدير', width: 15 },
        { key: 'status', header: 'الحالة', width: 17 },
        { key: 'respondents', header: 'عدد الردود', width: 14 },
        { key: 'enrolled', header: 'المسجلون', width: 14 },
        { key: 'turnout', header: 'نسبة المشاركة', width: 16 },
        { key: 'stdDev', header: 'الانحراف (σ)', width: 15 },
        { key: 'polarization', header: 'مؤشر التباين', width: 16 },
      ]
    : [
        { key: 'name', header: 'Course Title', width: 32 },
        { key: 'college', header: 'Faculty', width: 34 },
        { key: 'level', header: 'Academic Year', width: 16 },
        { key: 'instructor', header: 'Instructor', width: 22 },
        { key: 'mean', header: 'Mean (of 5)', width: 15 },
        { key: 'grade', header: 'Grade', width: 15 },
        { key: 'status', header: 'Status', width: 17 },
        { key: 'respondents', header: 'Respondents', width: 14 },
        { key: 'enrolled', header: 'Enrolled', width: 13 },
        { key: 'turnout', header: 'Turnout %', width: 14 },
        { key: 'stdDev', header: 'Std Dev (σ)', width: 14 },
        { key: 'polarization', header: 'Polarization %', width: 16 },
      ];

  summarySheet.columns = summaryCols.map((c) => ({ key: c.key, width: c.width }));

  addSheetBanner(
    summarySheet,
    summaryCols.length,
    isRtl
      ? 'جامعة شرق بورسعيد الأهلية — التقرير التحليلي لاستبيانات تقييم المقررات'
      : 'East Port Said National University — Course Evaluation Analytics Report',
    isRtl
      ? `تاريخ التصدير: ${dateStr}  |  حد التنبيه المعتمد: ${threshold.toFixed(2)}  |  إجمالي المقررات: ${subjects.length}`
      : `Exported: ${dateStr}  |  Alert Threshold: ${threshold.toFixed(2)}  |  Total Courses: ${subjects.length}`
  );

  const headerRow = summarySheet.getRow(4);
  summaryCols.forEach((col, i) => {
    headerRow.getCell(i + 1).value = col.header;
  });
  styleHeaderRow(headerRow);

  let sumMean = 0;
  let sumResp = 0;
  let sumEnrolled = 0;
  let flaggedTotal = 0;

  subjects.forEach((s, idx) => {
    const stdDev = calculateSubjectStdDev(s);
    const polarization = calculatePolarizationIndex(stdDev);
    const turnout = calcParticipationRate(s.respondents, s.enrolled);
    const isFlagged = s.mean < threshold;
    if (isFlagged) flaggedTotal++;
    sumMean += s.mean;
    sumResp += s.respondents;
    sumEnrolled += s.enrolled ?? 0;

    const row = summarySheet.addRow({
      name: tCourseName(s.name, lang),
      college: getCollegeName(s.college, lang),
      level: levels[s.level] ?? '',
      instructor: tInstructorName(s.instructor, lang),
      mean: Number(formatScore(s.mean)),
      grade: getGradeLabel(s.mean, threshold, lang),
      status: isFlagged
        ? isRtl
          ? 'يحتاج مراجعة'
          : 'Needs Review'
        : isRtl
          ? 'مستقر'
          : 'Healthy',
      respondents: s.respondents,
      enrolled: s.enrolled,
      turnout: turnout === null ? '—' : turnout / 100,
      stdDev: Number(formatScore(stdDev)),
      polarization: polarization / 100,
    });

    row.height = 24;
    const zebraFill = idx % 2 === 1 ? COLORS.zebra : COLORS.white;

    row.eachCell((cell, colNum) => {
      cell.font = { name: 'Cairo', size: 10.5, color: { argb: COLORS.ink } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNum <= 4 ? (isRtl ? 'right' : 'left') : 'center',
        wrapText: true,
      };
    });

    row.getCell(5).numFmt = '0.00';
    row.getCell(8).numFmt = '#,##0';
    row.getCell(9).numFmt = '#,##0';
    row.getCell(10).numFmt = '0%';
    row.getCell(11).numFmt = '0.00';
    row.getCell(12).numFmt = '0%';

    // تنسيق شرطي لعمود المتوسط والحالة
    if (isFlagged) {
      [5, 6, 7].forEach((colIdx) => {
        const c = row.getCell(colIdx);
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.badBg } };
        c.font = { name: 'Cairo', size: 10.5, bold: true, color: { argb: COLORS.badText } };
      });
    } else if (s.mean >= 4.3) {
      [5, 6].forEach((colIdx) => {
        const c = row.getCell(colIdx);
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.goodBg } };
        c.font = { name: 'Cairo', size: 10.5, bold: true, color: { argb: COLORS.goodText } };
      });
    }

    if (turnout !== null && turnout < 30) {
      const c = row.getCell(10);
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.warnBg } };
      c.font = { name: 'Cairo', size: 10.5, bold: true, color: { argb: COLORS.warnText } };
    }
  });

  // صف الإجماليات والمتوسط العام
  const avgAll = subjects.length > 0 ? sumMean / subjects.length : 0;
  const totalRow = summarySheet.addRow({
    name: isRtl ? `الإجمالي / المتوسط العام (${subjects.length} مقرر)` : `Total / Average (${subjects.length} courses)`,
    college: '',
    level: '',
    instructor: '',
    mean: Number(formatScore(avgAll)),
    grade: getGradeLabel(avgAll, threshold, lang),
    status: isRtl ? `${flaggedTotal} يحتاج مراجعة` : `${flaggedTotal} Flagged`,
    respondents: sumResp,
    enrolled: sumEnrolled,
    turnout: subjects.every((subject) => subject.enrolled !== null) && sumEnrolled > 0
      ? sumResp / sumEnrolled
      : '—',
    stdDev: '',
    polarization: '',
  });
  totalRow.height = 26;
  totalRow.eachCell((cell, colNum) => {
    cell.font = { name: 'Cairo', size: 11, bold: true, color: { argb: COLORS.navy } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.sky } };
    cell.border = THIN_BORDER;
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNum <= 4 ? (isRtl ? 'right' : 'left') : 'center',
    };
  });
  totalRow.getCell(5).numFmt = '0.00';
  totalRow.getCell(8).numFmt = '#,##0';
  totalRow.getCell(9).numFmt = '#,##0';
  totalRow.getCell(10).numFmt = '0%';

  // ==================== ورقة 2: تفصيل المحاور والأسئلة ====================
  const detailsSheet = workbook.addWorksheet(
    isRtl ? 'تفصيل الأسئلة' : 'Question Breakdown',
    {
      views: [{ rightToLeft: isRtl, state: 'frozen', ySplit: 4 }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
    }
  );

  const detailCols = isRtl
    ? [
        { key: 'course', header: 'المقرر', width: 28 },
        { key: 'college', header: 'الكلية', width: 28 },
        { key: 'section', header: 'المحور', width: 22 },
        { key: 'question', header: 'السؤال التقييمي', width: 42 },
        { key: 'mean', header: 'المتوسط', width: 13 },
        { key: 'c5', header: 'ممتاز', width: 11 },
        { key: 'c4', header: 'جيد جدًا', width: 11 },
        { key: 'c3', header: 'جيد', width: 11 },
        { key: 'c2', header: 'مقبول', width: 11 },
        { key: 'c1', header: 'ضعيف', width: 11 },
      ]
    : [
        { key: 'course', header: 'Course', width: 28 },
        { key: 'college', header: 'Faculty', width: 30 },
        { key: 'section', header: 'Dimension', width: 22 },
        { key: 'question', header: 'Evaluation Item', width: 44 },
        { key: 'mean', header: 'Mean', width: 13 },
        { key: 'c5', header: 'Excellent', width: 12 },
        { key: 'c4', header: 'Very Good', width: 12 },
        { key: 'c3', header: 'Good', width: 11 },
        { key: 'c2', header: 'Fair', width: 11 },
        { key: 'c1', header: 'Poor', width: 11 },
      ];

  detailsSheet.columns = detailCols.map((c) => ({ key: c.key, width: c.width }));
  addSheetBanner(
    detailsSheet,
    detailCols.length,
    isRtl
      ? 'التفصيل الإحصائي لمحاور وأسئلة الاستبيان (مقياس ليكرت الخماسي)'
      : 'Detailed Item-Level Likert Scale Distribution (5-to-1)',
    isRtl
      ? `عدد المقررات: ${subjects.length}  |  حد التنبيه: ${threshold.toFixed(2)}`
      : `Courses: ${subjects.length}  |  Threshold: ${threshold.toFixed(2)}`
  );

  const detHeaderRow = detailsSheet.getRow(4);
  detailCols.forEach((col, i) => {
    detHeaderRow.getCell(i + 1).value = col.header;
  });
  styleHeaderRow(detHeaderRow);

  let detIdx = 0;
  subjects.forEach((s) => {
    s.sections.forEach((sec) => {
      sec.questions.forEach((q) => {
        const row = detailsSheet.addRow({
          course: tCourseName(s.name, lang),
          college: getCollegeName(s.college, lang),
          section: tSectionName(sec.id, sec.name, lang),
          question: tQuestionText(q.text, lang),
          mean: Number(formatScore(q.mean)),
          c5: q.counts[0] ?? 0,
          c4: q.counts[1] ?? 0,
          c3: q.counts[2] ?? 0,
          c2: q.counts[3] ?? 0,
          c1: q.counts[4] ?? 0,
        });

        row.height = 24;
        const zebraFill = detIdx % 2 === 1 ? COLORS.zebra : COLORS.white;
        detIdx++;

        row.eachCell((cell, colNum) => {
          cell.font = { name: 'Cairo', size: 10, color: { argb: COLORS.ink } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
          cell.border = THIN_BORDER;
          cell.alignment = {
            vertical: 'middle',
            horizontal: colNum <= 4 ? (isRtl ? 'right' : 'left') : 'center',
            wrapText: true,
          };
        });

        row.getCell(5).numFmt = '0.00';
        [6, 7, 8, 9, 10].forEach((cIdx) => {
          row.getCell(cIdx).numFmt = '#,##0';
        });

        if (q.mean < threshold) {
          row.getCell(5).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: COLORS.badBg },
          };
          row.getCell(5).font = {
            name: 'Cairo',
            size: 10,
            bold: true,
            color: { argb: COLORS.badText },
          };
        }
      });
    });
  });

  // ==================== ورقة 3: الردود المفتوحة وتحليل الـ NLP ====================
  const commentsSheet = workbook.addWorksheet(
    isRtl ? 'التعليقات وتحليل NLP' : 'Comments & NLP',
    {
      views: [{ rightToLeft: isRtl, state: 'frozen', ySplit: 4 }],
    }
  );

  const commentCols = isRtl
    ? [
        { key: 'course', header: 'المقرر', width: 28 },
        { key: 'tone', header: 'تصنيف المشاعر (AI)', width: 18 },
        { key: 'topics', header: 'الموضوعات المستخرجة', width: 30 },
        { key: 'text', header: 'نص تعليق الطالب', width: 58 },
      ]
    : [
        { key: 'course', header: 'Course', width: 28 },
        { key: 'tone', header: 'Sentiment (AI)', width: 18 },
        { key: 'topics', header: 'Extracted Topics', width: 32 },
        { key: 'text', header: 'Student Comment', width: 60 },
      ];

  commentsSheet.columns = commentCols.map((c) => ({ key: c.key, width: c.width }));
  addSheetBanner(
    commentsSheet,
    commentCols.length,
    isRtl
      ? 'تحليل الردود المفتوحة بالذكاء الاصطناعي (تصنيف المشاعر والموضوعات)'
      : 'Open-Ended Student Comments — AI Sentiment & Topic Extraction',
    isRtl
      ? `تاريخ التقرير: ${dateStr}`
      : `Report Date: ${dateStr}`
  );

  const cmtHeaderRow = commentsSheet.getRow(4);
  commentCols.forEach((col, i) => {
    cmtHeaderRow.getCell(i + 1).value = col.header;
  });
  styleHeaderRow(cmtHeaderRow);

  let cmtIdx = 0;
  subjects.forEach((s) => {
    const courseTopics = analyzeCommentsTopics(s.comments);
    s.comments.forEach((comment) => {
      const toneLabel =
        comment.tone === 'pos'
          ? isRtl
            ? 'إيجابي'
            : 'Positive'
          : comment.tone === 'neg'
            ? isRtl
              ? 'يحتاج تحسين'
              : 'Needs Improvement'
            : isRtl
              ? 'محايد'
              : 'Neutral';

      const matchedTopicNames = courseTopics
        .filter((tp) => tp.sampleComments.includes(comment.text) || comment.topics?.includes(tp.id))
        .map((tp) => tTopicLabel(tp.id, tp.label, lang));

      const row = commentsSheet.addRow({
        course: tCourseName(s.name, lang),
        tone: toneLabel,
        topics: matchedTopicNames.join(isRtl ? '، ' : ', ') || (isRtl ? 'عام' : 'General'),
        text: tCommentText(comment.text, lang),
      });

      row.height = 24;
      const zebraFill = cmtIdx % 2 === 1 ? COLORS.zebra : COLORS.white;
      cmtIdx++;

      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Cairo', size: 10, color: { argb: COLORS.ink } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
        cell.border = THIN_BORDER;
        cell.alignment = {
          vertical: 'middle',
          horizontal: colNum === 2 ? 'center' : isRtl ? 'right' : 'left',
          wrapText: true,
        };
      });

      const toneCell = row.getCell(2);
      if (comment.tone === 'neg') {
        toneCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.badBg } };
        toneCell.font = { name: 'Cairo', size: 10, bold: true, color: { argb: COLORS.badText } };
      } else if (comment.tone === 'pos') {
        toneCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.goodBg } };
        toneCell.font = { name: 'Cairo', size: 10, bold: true, color: { argb: COLORS.goodText } };
      }
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerBlobDownload(buffer as ArrayBuffer, `${fileName}.xlsx`);
}
