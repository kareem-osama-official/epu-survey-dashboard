import { useEffect, useState, type FormEvent } from 'react';
import { BdiNumber } from '@/components/common/BdiNumber';
import { Gauge } from '@/components/common/Gauge';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import { tCourseName, tInstructorName } from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import type { Subject, SubjectPeerStats } from '@/types/survey';
import { analyzeSubjectWithPython } from '@/ai/pythonAiClient';
import { exportSubjectsToExcel } from '@/utils/exporters';
import { exportSubjectToPdf } from '@/utils/pdfExporter';
import {
  getCollegeName,
  getCoursePercentileRank,
  getGradeLabel,
  isBelowThreshold,
} from '@/utils/surveyHelpers';

interface SubjectHeroProps {
  subject: Subject;
  peerStats: SubjectPeerStats;
}

export function SubjectHero({ subject, peerStats }: SubjectHeroProps) {
  const {
    settings,
    lastSyncStamp,
    actionPlans,
    updateSubjectMeta,
    notify,
    lang,
    t,
  } = useSurvey();
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [editing, setEditing] = useState(false);

  const courseName = tCourseName(subject.name, lang);
  const instructorName = tInstructorName(subject.instructor, lang);

  const [draftName, setDraftName] = useState(subject.name);
  const [draftInstructor, setDraftInstructor] = useState(subject.instructor);
  const [draftEnrolled, setDraftEnrolled] = useState(subject.enrolled);

  useEffect(() => {
    setDraftName(subject.name);
    setDraftInstructor(subject.instructor);
    setDraftEnrolled(subject.enrolled);
    setEditing(false);
  }, [subject.id, subject.name, subject.instructor, subject.enrolled]);

  const isBad = isBelowThreshold(subject.mean, settings.threshold);
  const percentileRank = getCoursePercentileRank(
    peerStats.peers.map((p) => p.mean),
    subject.mean
  );

  const handleSaveMeta = (event: FormEvent) => {
    event.preventDefault();
    if (!draftName.trim() || !draftInstructor.trim()) return;
    updateSubjectMeta(subject.id, {
      name: draftName.trim(),
      instructor: draftInstructor.trim(),
      enrolled:
        draftEnrolled === null ? null : Math.max(subject.respondents, draftEnrolled),
    });
    setEditing(false);
  };

  const handleDownloadPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportSubjectToPdf(
        subject,
        peerStats,
        await analyzeSubjectWithPython(subject, peerStats, settings.threshold, lang),
        actionPlans,
        settings.threshold,
        lang
      );
      notify(
        lang === 'en'
          ? `Downloaded PDF report for "${courseName}".`
          : `تم تحميل ملف PDF لتقرير «${courseName}» بنجاح.`
      );
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : lang === 'en'
            ? 'Could not generate the PDF report.'
            : 'تعذر إنشاء تقرير PDF.'
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      await exportSubjectsToExcel(
        [subject],
        `EPU_Course_${subject.id}`,
        settings.threshold,
        lang
      );
      notify(
        lang === 'en'
          ? `Exported styled Excel report for "${courseName}".`
          : `تم تصدير تقرير Excel المنسق لمادة «${courseName}».`
      );
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <>
      <section className="ud-sub-hero">
        <Gauge
          value={subject.mean}
          threshold={settings.threshold}
          size={112}
          label={t.outOf5}
        />

        <div className="ud-sh-t">
          <div className="ud-eyebrow">
            {getCollegeName(subject.college, lang)} · {LEVELS_BY_LANG[lang][subject.level] ?? ''}
          </div>
          <h1 className="ud-title">{courseName}</h1>
          <div className="ud-ci">{instructorName}</div>
          <div className="ud-hero-subbadges">
            <span className={`ud-grade${isBad ? ' is-bad' : ''}`}>
              {getGradeLabel(subject.mean, settings.threshold, lang)}
            </span>
            <span className="ud-mini-badge">
              {t.percentileBadge(percentileRank)}
            </span>
            {subject.source === 'google_form' ? (
              <span className="ud-mini-badge is-imp">{t.googleConnectedBadge}</span>
            ) : subject.source === 'imported' ? (
              <span className="ud-mini-badge is-imp">{t.importedDataBadge}</span>
            ) : null}
            <span className="ud-sync-pill">
              <i className="ud-live-dot" aria-hidden="true" />
              {t.autoSyncActive} · <BdiNumber value={lastSyncStamp} />
            </span>
          </div>
        </div>

        <div className="ud-actions">
          <button
            type="button"
            className="ud-btn is-dark"
            disabled={exportingPdf}
            onClick={() => void handleDownloadPdf()}
          >
            <Icon name="file" />
            <span>{exportingPdf ? t.exportingPdfBtn : t.exportPdfBtn}</span>
          </button>
          <button
            type="button"
            className="ud-btn"
            disabled={exportingExcel}
            onClick={() => void handleExportExcel()}
          >
            <Icon name="down" />
            <span>{t.exportExcelBtn}</span>
          </button>
          <button
            type="button"
            className="ud-btn"
            onClick={() => setEditing((prev) => !prev)}
          >
            <Icon name="edit" />
            <span>{t.editCourseMetaBtn}</span>
          </button>
        </div>
      </section>

      {editing ? (
        <form className="ud-panel ud-meta-edit-form" onSubmit={handleSaveMeta}>
          <label className="ud-field">
            <span>{t.courseNameLabel}</span>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              required
            />
          </label>
          <label className="ud-field">
            <span>{t.defaultInstructor}</span>
            <input
              type="text"
              value={draftInstructor}
              onChange={(e) => setDraftInstructor(e.target.value)}
              required
            />
          </label>
          <label className="ud-field">
            <span>{t.defaultEnrolled}</span>
            <input
              type="number"
              min={subject.respondents}
              value={draftEnrolled ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                setDraftEnrolled(raw === '' ? null : Math.max(subject.respondents, Number(raw) || subject.respondents));
              }}
            />
          </label>
          <div className="ud-meta-edit-actions">
            <button type="submit" className="ud-btn is-dark">
              <Icon name="check" />
              <span>{t.saveChangesBtn}</span>
            </button>
            <button
              type="button"
              className="ud-btn"
              onClick={() => setEditing(false)}
            >
              {t.cancelBtn}
            </button>
          </div>
        </form>
      ) : null}
    </>
  );
}
