import { Link } from 'react-router-dom';
import { BdiNumber } from '@/components/common/BdiNumber';
import { Gauge } from '@/components/common/Gauge';
import { useSurvey } from '@/context/SurveyContext';
import { tCourseName, tInstructorName } from '@/i18n/dataTranslations';
import type { Subject } from '@/types/survey';
import { calcParticipationRate, formatDelta } from '@/utils/formatters';
import {
  calculatePolarizationIndex,
  calculateSubjectStdDev,
  calculateTrendDelta,
  getSampleReliability,
  isHighPolarization,
} from '@/utils/statistics';
import {
  getGradeLabel,
  getTotalQuestionsCount,
  isBelowThreshold,
} from '@/utils/surveyHelpers';

interface SubjectCardProps {
  subject: Subject;
}

export function SubjectCard({ subject }: SubjectCardProps) {
  const { settings, lang, t } = useSurvey();
  const isBad = isBelowThreshold(subject.mean, settings.threshold);
  const participationRate = calcParticipationRate(subject.respondents, subject.enrolled);
  const questionsCount = getTotalQuestionsCount(subject);
  const stdDev = calculateSubjectStdDev(subject);
  const polarization = calculatePolarizationIndex(stdDev);
  const reliability = getSampleReliability(subject.respondents, subject.enrolled, lang);
  const trendDelta = calculateTrendDelta(subject.termHistory);
  const forwardArrow = lang === 'ar' ? '←' : '→';

  return (
    <Link
      to={`/subject/${subject.id}`}
      className={`ud-card${isBad ? ' is-bad' : ''}`}
    >
      <div className="ud-cm">
        <Gauge value={subject.mean} threshold={settings.threshold} size={76} />
        <div className="ud-cinfo">
          {(subject.source !== 'demo' ||
            isHighPolarization(polarization) ||
            reliability.level === 'low') ? (
            <div className="ud-card-badges">
              {subject.source === 'google_form' ? (
                <span className="ud-mini-badge is-imp">Google Forms</span>
              ) : subject.source === 'imported' ? (
                <span className="ud-mini-badge is-imp">{t.cardImported}</span>
              ) : null}
              {isHighPolarization(polarization) ? (
                <span className="ud-mini-badge is-warn">
                  {t.cardPolarization} <BdiNumber value={`${polarization}%`} />
                </span>
              ) : null}
              {reliability.level === 'low' ? (
                <span className="ud-mini-badge is-muted">{t.cardLowSample}</span>
              ) : null}
            </div>
          ) : null}

          <span className="ud-cn">{tCourseName(subject.name, lang)}</span>
          <span className="ud-ci">{tInstructorName(subject.instructor, lang)}</span>

          <div className="ud-card-subline">
            <span className={`ud-grade${isBad ? ' is-bad' : ''}`}>
              {isBad ? t.cardAlertPrefix : ''}
              {getGradeLabel(subject.mean, settings.threshold, lang)}
            </span>
            {subject.termHistory.length >= 2 ? (
              <span
                className={`ud-delta-mini ${
                  trendDelta >= 0.05
                    ? 'is-up'
                    : trendDelta <= -0.05
                      ? 'is-down'
                      : 'is-flat'
                }`}
              >
                {trendDelta >= 0.05 ? '▲ ' : trendDelta <= -0.05 ? '▼ ' : '• '}
                <BdiNumber value={formatDelta(trendDelta)} />
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="ud-cstats">
        <span>
          <b>
            <BdiNumber value={subject.respondents} />
          </b>
          {t.statResponses}
        </span>
        <span>
          <b>
            <BdiNumber value={participationRate === null ? '—' : `${participationRate}%`} />
          </b>
          {t.statParticipation}
        </span>
        <span>
          <b>
            <BdiNumber value={questionsCount} />
          </b>
          {t.statQuestions}
        </span>
      </div>

      <span className="ud-open">
        {t.openAnalysis} {forwardArrow}
      </span>
    </Link>
  );
}
