import { topK } from '@/algorithms';
import { BdiNumber } from '@/components/common/BdiNumber';
import { KpiCard } from '@/components/common/KpiCard';
import { ComparisonBars } from '@/components/dashboard/ComparisonBars';
import { DashboardToolbar } from '@/components/dashboard/DashboardToolbar';
import { FilterBar } from '@/components/dashboard/FilterBar';
import { SubjectGrid } from '@/components/dashboard/SubjectGrid';
import { useSurvey } from '@/context/SurveyContext';
import { tCourseName } from '@/i18n/dataTranslations';
import { formatScore } from '@/utils/formatters';
import {
  calculateAverage,
  countBelowThresholdViaBinarySearch,
  filterAndSortSubjects,
  getGradeLabel,
} from '@/utils/surveyHelpers';

export function DashboardPage() {
  const { accessibleSubjects, filters, setFilters, settings, lang, t } =
    useSurvey();
  const subjects = filterAndSortSubjects(
    accessibleSubjects,
    filters,
    settings.threshold
  );

  const levelAverage = calculateAverage(subjects.map((s) => s.mean));
  const flaggedCount = countBelowThresholdViaBinarySearch(
    subjects,
    settings.threshold
  );
  const totalRespondents = subjects.reduce((acc, s) => acc + s.respondents, 0);
  const topSubject = topK(subjects, 1, (a, b) => b.mean - a.mean)[0];

  return (
    <>
      <FilterBar />

      <DashboardToolbar visibleSubjects={subjects} />

      <section className="ud-kpis">
        <KpiCard
          icon="chart"
          label={t.kpiLevelAvg}
          value={
            <>
              <BdiNumber value={formatScore(levelAverage)} />{' '}
              <small>{t.outOf5}</small>
            </>
          }
          hint={getGradeLabel(levelAverage, settings.threshold, lang)}
        />
        <KpiCard
          icon="users"
          label={t.kpiTotalResp}
          value={<BdiNumber value={totalRespondents} />}
          hint={
            <>
              <BdiNumber value={subjects.length} /> {t.inCourses}
            </>
          }
        />
        <KpiCard
          icon="star"
          label={t.kpiTopCourse}
          value={
            <span className="ud-kv-s">
              {topSubject ? tCourseName(topSubject.name, lang) : '—'}
            </span>
          }
          hint={
            topSubject ? (
              <>
                {t.meanLabel} <BdiNumber value={formatScore(topSubject.mean)} />
              </>
            ) : undefined
          }
        />
        <KpiCard
          icon="bell"
          label={t.kpiAlertedCourses}
          value={<BdiNumber value={flaggedCount} />}
          hint={`${t.belowThresholdHint} ${settings.threshold.toFixed(2)}`}
          tone={flaggedCount > 0 ? 'bad' : undefined}
        />
      </section>

      {subjects.length > 0 ? (
        <>
          <ComparisonBars
            subjects={subjects}
            filters={filters}
            levelAverage={levelAverage}
            threshold={settings.threshold}
          />
          <SubjectGrid subjects={subjects} />
        </>
      ) : (
        <section className="ud-panel ud-empty-state">
          <h2 className="ud-h">{t.emptyCoursesTitle}</h2>
          <p className="ud-p">{t.emptyCoursesBody}</p>
          <button
            type="button"
            className="ud-btn is-dark"
            onClick={() =>
              setFilters({
                ...filters,
                search: '',
                onlyAlerted: false,
              })
            }
          >
            {t.resetFiltersBtn}
          </button>
        </section>
      )}
    </>
  );
}
