import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { median } from '@/algorithms';
import { generateUniversityExecutiveInsights } from '@/ai/analyticsEngine';
import { BdiNumber } from '@/components/common/BdiNumber';
import { Icon } from '@/components/common/Icon';
import { KpiCard } from '@/components/common/KpiCard';
import { useSurvey } from '@/context/SurveyContext';
import { COLLEGES } from '@/data/constants';
import {
  tCourseName,
  tInstructorName,
  tSectionName,
  tSectionShortName,
} from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import { exportSubjectsToExcel } from '@/utils/exporters';
import { calcParticipationRate, formatScore } from '@/utils/formatters';
import { exportExecutiveOverviewToPdf } from '@/utils/pdfExporter';
import {
  calculateAverage,
  clusterCollegeCourses,
  countExcellentCoursesViaBinarySearch,
  getCollegeLevelMatrix,
  getCollegeName,
  getSystemicSectionStats,
  isBelowThreshold,
} from '@/utils/surveyHelpers';

export function ExecutiveOverviewPage() {
  const {
    accessibleSubjects,
    settings,
    filters,
    setFilters,
    notify,
    lang,
    t,
  } = useSurvey();
  const navigate = useNavigate();
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [clusterCollegeId, setClusterCollegeId] = useState<string>(
    () => filters.college || COLLEGES[0]?.id || 'cs'
  );

  const insights = generateUniversityExecutiveInsights(
    accessibleSubjects,
    settings.threshold,
    lang
  );
  const matrix = getCollegeLevelMatrix(accessibleSubjects, settings.threshold);
  const systemicSections = getSystemicSectionStats(
    accessibleSubjects,
    settings.threshold
  );
  const excellentCount = useMemo(
    () => countExcellentCoursesViaBinarySearch(accessibleSubjects, 4.5),
    [accessibleSubjects]
  );

  const collegeClusters = useMemo(() => {
    const courses = accessibleSubjects.filter((s) => s.college === clusterCollegeId);
    return clusterCollegeCourses(courses, 3);
  }, [accessibleSubjects, clusterCollegeId]);

  const levels = LEVELS_BY_LANG[lang];

  const knownParticipation = accessibleSubjects
    .map((s) => calcParticipationRate(s.respondents, s.enrolled))
    .filter((rate): rate is number => rate !== null);
  const avgParticipation = knownParticipation.length > 0
    ? Math.round(knownParticipation.reduce((acc, rate) => acc + rate, 0) / knownParticipation.length)
    : null;

  const handleCellClick = (collegeId: string, levelIndex: number) => {
    setFilters({ ...filters, college: collegeId, level: levelIndex });
    navigate('/');
  };

  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      await exportSubjectsToExcel(
        accessibleSubjects,
        'EPU_Executive_Quality_Report',
        settings.threshold,
        lang
      );
      notify(
        lang === 'en'
          ? 'Exported full styled Excel report.'
          : 'تم تصدير التقرير التنفيذي الشامل بصيغة Excel المنسق.'
      );
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportExecutiveOverviewToPdf(
        accessibleSubjects,
        settings.threshold,
        lang
      );
      notify(
        lang === 'en'
          ? 'Downloaded Executive PDF report.'
          : 'تم تحميل التقرير التنفيذي الشامل بصيغة PDF.'
      );
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <>
      <section className="ud-kpis ud-kpis--5 ud-gap">
        <KpiCard
          icon="chart"
          label={t.overviewOverallMean}
          value={
            <>
              <BdiNumber value={formatScore(insights.overallMean)} />{' '}
              <small>{t.outOf5}</small>
            </>
          }
          hint={t.acrossCourses(accessibleSubjects.length)}
        />
        <KpiCard
          icon="users"
          label={t.kpiTotalResp}
          value={<BdiNumber value={insights.totalRespondents} />}
            hint={avgParticipation === null ? '—' : t.avgParticipationSub(avgParticipation)}
        />
        <KpiCard
          icon="star"
          label={t.overviewExcellentCourses}
          value={<BdiNumber value={excellentCount} />}
          hint={t.overviewExcellentHint}
        />
        <KpiCard
          icon="bell"
          label={t.overviewCoursesBelow}
          value={<BdiNumber value={insights.alertedCount} />}
          hint={`${t.thresholdShort}: ${settings.threshold.toFixed(2)}`}
          tone={insights.alertedCount > 0 ? 'bad' : undefined}
        />
        <KpiCard
          icon="alert"
          label={t.overviewWeakestSection}
          value={
            <span className="ud-kv-s">
              {insights.weakestSystemicSection?.name ?? '—'}
            </span>
          }
          hint={
            insights.weakestSystemicSection ? (
              <>
                {t.meanLabel}{' '}
                <BdiNumber value={formatScore(insights.weakestSystemicSection.mean)} />
              </>
            ) : undefined
          }
        />
      </section>

      <section className="ud-panel">
        <div className="ud-sech">
          <div>
            <h2 className="ud-h">{t.heatmapTitle}</h2>
            <p className="ud-p">{t.heatmapSub}</p>
          </div>
          <div className="ud-hm-actions">
            <button
              type="button"
              className="ud-btn is-dark"
              disabled={exportingPdf}
              onClick={() => void handleExportPdf()}
            >
              <Icon name="file" />
              <span>{exportingPdf ? t.exportingPdfBtn : t.exportExecutivePdf}</span>
            </button>
            <button
              type="button"
              className="ud-btn"
              disabled={exportingExcel}
              onClick={() => void handleExportExcel()}
            >
              <Icon name="down" />
              <span>{t.exportAllExcel}</span>
            </button>
          </div>
        </div>

        <div className="ud-heatmap-wrap">
          <table className="ud-heatmap">
            <thead>
              <tr>
                <th>{t.heatmapCorner}</th>
                {levels.map((lvl) => (
                  <th key={lvl}>{lvl}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COLLEGES.map((col) => {
                const colMeans = accessibleSubjects
                  .filter((s) => s.college === col.id)
                  .map((s) => s.mean);
                const colAvg = calculateAverage(colMeans);
                const colMed = median(colMeans);
                return (
                <tr key={col.id}>
                  <th>
                    <div>{lang === 'en' ? col.nameEn : col.name}</div>
                    <small className="ud-hm-col-note">
                      {lang === 'en' ? col.degreeNoteEn : col.degreeNoteAr}
                    </small>
                    {colMeans.length > 0 ? (
                      <small
                        className="ud-hm-col-stats"
                        title={t.medianOutliersNote}
                      >
                        {t.meanLabel}: <BdiNumber value={formatScore(colAvg)} /> ·{' '}
                        {t.medianLabel}: <BdiNumber value={formatScore(colMed)} /> ⓘ
                      </small>
                    ) : null}
                  </th>
                  {levels.map((_, lvlIdx) => {
                    const cell = matrix.find(
                      (m) => m.collegeId === col.id && m.levelIndex === lvlIdx
                    );

                    if (!cell || !cell.isApplicable) {
                      return (
                        <td key={lvlIdx}>
                          <div className="ud-hm-na">
                            <span>—</span>
                            <small>{t.heatmapNotApplicable}</small>
                          </div>
                        </td>
                      );
                    }

                    if (cell.count === 0) {
                      return (
                        <td key={lvlIdx}>
                          <div className="ud-hm-na">
                            <span>—</span>
                          </div>
                        </td>
                      );
                    }

                    const tone =
                      cell.mean < settings.threshold
                        ? 'is-bad'
                        : cell.mean >= 4.2
                          ? 'is-great'
                          : 'is-ok';

                    return (
                      <td key={lvlIdx}>
                        <button
                          type="button"
                          className={`ud-hm-cell ${tone}`}
                          onClick={() => handleCellClick(col.id, lvlIdx)}
                        >
                          <b>
                            <BdiNumber value={formatScore(cell.mean)} />
                          </b>
                          <small>
                            <BdiNumber value={cell.count} /> {t.heatmapCoursesUnit}
                            {cell.alertedCount > 0 ? (
                              <>
                                {' '}
                                ·{' '}
                                <span className="ud-hm-alert">
                                  <BdiNumber value={cell.alertedCount} />{' '}
                                  {t.heatmapAlertUnit}
                                </span>
                              </>
                            ) : null}
                          </small>
                        </button>
                      </td>
                    );
                  })}
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="ud-p ud-hm-median-note">{t.medianOutliersNote}</p>
      </section>

      <div className="ud-two">
        <section className="ud-panel">
          <h2 className="ud-h">{t.systemicSectionsTitle}</h2>
          <p className="ud-p">{t.systemicSectionsSub}</p>
          <div className="ud-bars">
            {systemicSections.map((sec) => {
              const isBad = isBelowThreshold(sec.mean, settings.threshold);
              return (
                <div key={sec.id} className="ud-bar is-static">
                  <span className="ud-bn">{tSectionName(sec.id, sec.name, lang)}</span>
                  <span className="ud-track">
                    <span
                      className={`ud-fill${isBad ? ' is-bad' : ''}`}
                      style={{ width: `${(sec.mean / 5) * 100}%` }}
                    />
                    <span
                      className="ud-mark is-thr"
                      style={{ insetInlineStart: `${(settings.threshold / 5) * 100}%` }}
                    />
                  </span>
                  <span className="ud-bv">
                    <BdiNumber value={formatScore(sec.mean)} />
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="ud-panel">
          <div className="ud-sech">
            <h2 className="ud-h">{t.priorityReviewTitle}</h2>
            <span className="ud-pill is-neg">
              {t.belowWord} <BdiNumber value={settings.threshold.toFixed(2)} />
            </span>
          </div>
          {insights.prioritySubjects.length > 0 ? (
            <ul className="ud-priority-list">
              {insights.prioritySubjects.map((sub) => (
                <li key={sub.id}>
                  <Link to={`/subject/${sub.id}`} className="ud-priority-link">
                    <div>
                      <b>{tCourseName(sub.name, lang)}</b>
                      <small>
                        {getCollegeName(sub.college, lang)} · {levels[sub.level] ?? ''} ·{' '}
                        {tInstructorName(sub.instructor, lang)}
                      </small>
                    </div>
                    <span className="ud-grade is-bad">
                      <BdiNumber value={formatScore(sub.mean)} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ud-p">{t.noUrgentCourses}</p>
          )}
        </section>
      </div>

      <section className="ud-panel ud-cluster-section">
        <div className="ud-sech">
          <div>
            <h2 className="ud-h">{t.clustersSectionTitle}</h2>
            <p className="ud-p">{t.clustersSectionSub}</p>
          </div>
          <label className="ud-cluster-select-wrap">
            <span>{t.clusterSelectCollegeLabel}</span>
            <select
              className="ud-cluster-select"
              value={clusterCollegeId}
              onChange={(e) => setClusterCollegeId(e.target.value)}
            >
              {COLLEGES.map((col) => (
                <option key={col.id} value={col.id}>
                  {lang === 'en' ? col.nameEn : col.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="ud-cluster-grid">
          {collegeClusters.map((group, idx) => {
            const weakName = group.weakestSection
              ? tSectionShortName(group.weakestSection.id, group.weakestSection.id, lang)
              : '—';
            return (
              <article key={idx} className="ud-ai-box ud-cluster-card">
                <h3>{t.clusterTitle(idx + 1, group.members.length)}</h3>
                {group.weakestSection ? (
                  <p className="ud-cluster-weak">
                    <span>{t.clusterWeakestLabel}:</span>{' '}
                    <strong>
                      {weakName} (<BdiNumber value={formatScore(group.weakestSection.mean)} />)
                    </strong>
                  </p>
                ) : null}
                <p className="ud-cluster-rec">
                  {t.clusterAdminRec(weakName, group.members.length)}
                </p>
                <ul className="ud-cluster-list">
                  {group.members.map((course) => (
                    <li key={course.id}>
                      <Link to={`/subject/${course.id}`} className="ud-cluster-link">
                        {tCourseName(course.name, lang)}
                      </Link>
                      <span
                        className={`ud-pill ${
                          course.mean < settings.threshold ? 'is-neg' : 'is-pos'
                        }`}
                      >
                        <BdiNumber value={formatScore(course.mean)} />
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
