import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { analyzeSubjectWithPython } from '@/ai/pythonAiClient';
import { BdiNumber } from '@/components/common/BdiNumber';
import { Icon } from '@/components/common/Icon';
import { KpiCard } from '@/components/common/KpiCard';
import { TrendLineChart } from '@/components/common/TrendLineChart';
import { ActionPlanPanel } from '@/components/subject/ActionPlanPanel';
import { CommentsPanel } from '@/components/subject/CommentsPanel';
import { SectionBreakdown } from '@/components/subject/SectionBreakdown';
import { SectionCards } from '@/components/subject/SectionCards';
import { SubjectAiPanel } from '@/components/subject/SubjectAiPanel';
import { SubjectHero } from '@/components/subject/SubjectHero';
import { useSurvey } from '@/context/SurveyContext';
import { tCourseName, tInstructorName } from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import { formatDelta, formatScore } from '@/utils/formatters';
import {
  calculatePolarizationIndex,
  calculateSubjectStdDev,
  calculateTrendDelta,
  getSampleReliability,
  isHighPolarization,
} from '@/utils/statistics';
import {
  findNearestReferenceCourse,
  getCollegeName,
  getQuestionExtremes,
  getSubjectPeerStats,
  isBelowThreshold,
} from '@/utils/surveyHelpers';
import { NotFoundPage } from './NotFoundPage';

export function SubjectDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { allSubjects, getSubjectById, settings, lang, t } = useSurvey();
  const [aiReport, setAiReport] = useState<Awaited<ReturnType<typeof analyzeSubjectWithPython>> | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [id]);

  const subject = id ? getSubjectById(id) : undefined;

  const referenceMatch = useMemo(() => {
    if (!subject) return null;
    const collegeCourses = allSubjects.filter((s) => s.college === subject.college);
    return findNearestReferenceCourse(
      collegeCourses,
      subject.id,
      settings.threshold
    );
  }, [allSubjects, subject, settings.threshold]);
  const peerStats = useMemo(
    () => subject ? getSubjectPeerStats(allSubjects, subject) : null,
    [allSubjects, subject]
  );

  useEffect(() => {
    if (!subject || !peerStats) return;
    let active = true;
    setAiReport(null);
    setAiError(null);
    void analyzeSubjectWithPython(subject, peerStats, settings.threshold, lang)
      .then((report) => {
        if (active) setAiReport(report);
      })
      .catch((error: unknown) => {
        if (active) {
          setAiError(error instanceof Error ? error.message : 'تعذر تحليل المقرر بمحرك Python المحلي.');
        }
      });
    return () => {
      active = false;
    };
  }, [subject, peerStats, settings.threshold, lang]);

  if (!subject) {
    return <NotFoundPage />;
  }

  if (!peerStats) return <NotFoundPage />;
  const allQuestions = subject.sections.flatMap((section) => section.questions);
  const { best, worst } = getQuestionExtremes(allQuestions);
  const stdDev = calculateSubjectStdDev(subject);
  const polarization = calculatePolarizationIndex(stdDev);
  const reliability = getSampleReliability(subject.respondents, subject.enrolled, lang);
  const trendDelta = calculateTrendDelta(subject.termHistory);
  const backArrow = lang === 'ar' ? '→' : '←';

  return (
    <>
      <Link to="/" className="ud-back">
        {backArrow} {t.backToCourses}
      </Link>

      <SubjectHero subject={subject} peerStats={peerStats} />

      {isBelowThreshold(subject.mean, settings.threshold) ? (
        <div className="ud-alert">
          <Icon name="bell" />
          <span>
            {t.subjectAlertBanner(
              formatScore(subject.mean),
              settings.threshold.toFixed(2)
            )}
          </span>
        </div>
      ) : null}

      {isHighPolarization(polarization) ? (
        <div className="ud-warn-banner">
          <Icon name="alert" />
          <span>{t.polarizationAlertBanner(polarization, formatScore(stdDev))}</span>
        </div>
      ) : null}

      {reliability.level === 'low' ? (
        <div className="ud-warn-banner">
          <Icon name="users" />
          <span>{reliability.note}</span>
        </div>
      ) : null}

      <div className="ud-detect">
        <b>{t.autoDetectTitle}</b>
        <span>
          {t.autoDetectBody(
            subject.sections.length,
            allQuestions.length,
            subject.openCount
          )}
        </span>
      </div>

      <section className="ud-kpis">
        <KpiCard
          icon="star"
          label={t.kpiRankZ}
          value={
            <>
              <BdiNumber value={peerStats.rank} />{' '}
              <small>
                {t.ofWord} <BdiNumber value={peerStats.peers.length} />
              </small>
            </>
          }
          hint={`Z = ${formatDelta(peerStats.zScore)} (${
            peerStats.diffFromLevel >= 0 ? t.higherWord : t.lowerWord
          } ${t.byWord} ${formatScore(Math.abs(peerStats.diffFromLevel))})`}
        />
        <KpiCard
          icon="users"
          label={t.kpiSampleRel}
          value={<BdiNumber value={`${reliability.rate}%`} />}
          hint={`${reliability.label} (${subject.respondents} ${t.ofWord} ${subject.enrolled ?? '—'})`}
          tone={reliability.level === 'low' ? 'bad' : undefined}
        />
        <KpiCard
          icon="sliders"
          label={t.kpiStdDev}
          value={<BdiNumber value={formatScore(stdDev)} />}
          hint={`${t.polarizationPrefix}: ${polarization}%`}
          tone={isHighPolarization(polarization) ? 'bad' : undefined}
        />
        <KpiCard
          icon={trendDelta >= 0 ? 'trendUp' : 'trendDown'}
          label={t.kpiTrend}
          value={<BdiNumber value={formatDelta(trendDelta)} />}
          hint={
            subject.termHistory.length >= 2
              ? trendDelta >= 0.1
                ? t.trendImproved
                : trendDelta <= -0.1
                  ? t.trendDeclined
                  : t.trendStable
              : t.singleTerm
          }
          tone={trendDelta <= -0.2 ? 'bad' : undefined}
        />
      </section>

      {subject.termHistory.length >= 2 ? (
        <section className="ud-panel">
          <div className="ud-sech">
            <div>
              <h2 className="ud-h">{t.trendPanelTitle}</h2>
              <p className="ud-p">{t.trendPanelSub}</p>
            </div>
            <span className="ud-pill">
              {t.thresholdLineLegend} (<BdiNumber value={settings.threshold.toFixed(2)} />)
            </span>
          </div>
          <TrendLineChart
            threshold={settings.threshold}
            lang={lang}
            thresholdLabel={t.thresholdLineLegend}
            ariaLabel={t.trendPanelTitle}
            series={[
              {
                id: subject.id,
                label: tCourseName(subject.name, lang),
                color: '#1456a8',
                points: subject.termHistory,
              },
            ]}
          />
        </section>
      ) : null}

      {aiReport ? (
        <SubjectAiPanel subjectId={subject.id} report={aiReport} />
      ) : (
        <section className="ud-panel" role={aiError ? 'alert' : 'status'}>
          <h2 className="ud-h">{t.aiPanelTitle}</h2>
          <p className="ud-p">{aiError ?? t.aiThinking}</p>
        </section>
      )}

      {referenceMatch ? (
        <section className="ud-panel ud-ref-panel">
          <div className="ud-sech">
            <div className="ud-ai-title">
              <span className="ud-ai-icon is-pos">
                <Icon name="star" />
              </span>
              <div>
                <h2 className="ud-h">{t.refCourseTitle}</h2>
                <p className="ud-p">{t.refCourseSub}</p>
              </div>
            </div>
            <span className="ud-pill is-pos">
              {t.meanLabel}: <BdiNumber value={formatScore(referenceMatch.subject.mean)} />
            </span>
          </div>

          <div className="ud-ref-card">
            <div className="ud-ref-meta">
              <strong className="ud-ref-name">
                {tCourseName(referenceMatch.subject.name, lang)}
              </strong>
              <span className="ud-mut-inline">
                {getCollegeName(referenceMatch.subject.college, lang)} ·{' '}
                {LEVELS_BY_LANG[lang][referenceMatch.subject.level] ?? ''} ·{' '}
                {tInstructorName(referenceMatch.subject.instructor, lang)}
              </span>
            </div>
            <div className="ud-ref-actions">
              <span className="ud-pill">
                {t.refCourseDistance}: <BdiNumber value={referenceMatch.distance.toFixed(2)} />
              </span>
              <Link to={`/subject/${referenceMatch.subject.id}`} className="ud-btn is-dark">
                <span>{t.refCourseOpenBtn}</span>
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <SectionBreakdown sections={subject.sections} />

      <SectionCards sections={subject.sections} />

      <CommentsPanel
        comments={subject.comments}
        bestQuestion={best}
        worstQuestion={worst}
      />

      <ActionPlanPanel subjectId={subject.id} />
    </>
  );
}
