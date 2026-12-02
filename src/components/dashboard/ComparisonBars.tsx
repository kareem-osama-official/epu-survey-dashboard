import { Link } from 'react-router-dom';
import { BdiNumber } from '@/components/common/BdiNumber';
import { useSurvey } from '@/context/SurveyContext';
import { tCourseName } from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import type { FilterState, Subject } from '@/types/survey';
import { formatDelta, formatScore } from '@/utils/formatters';
import { calculateTrendDelta } from '@/utils/statistics';
import { getCollegeName, isBelowThreshold } from '@/utils/surveyHelpers';

interface ComparisonBarsProps {
  subjects: Subject[];
  filters: FilterState;
  levelAverage: number;
  threshold: number;
}

export function ComparisonBars({
  subjects,
  filters,
  levelAverage,
  threshold,
}: ComparisonBarsProps) {
  const { lang, t } = useSurvey();
  const levels = LEVELS_BY_LANG[lang];

  return (
    <section className="ud-panel">
      <div className="ud-ph">
        <div>
          <h2 className="ud-h">{t.comparisonTitle}</h2>
          <p className="ud-p">
            {getCollegeName(filters.college, lang)} · {levels[filters.level] ?? ''}
          </p>
        </div>
        <div className="ud-key">
          <span>
            <i className="ud-k-avg" />
            {t.legendLevelAvg} <BdiNumber value={formatScore(levelAverage)} />
          </span>
          <span>
            <i className="ud-k-thr" />
            {t.legendThreshold} <BdiNumber value={threshold.toFixed(2)} />
          </span>
        </div>
      </div>

      <div className="ud-bars">
        {subjects.map((subject, index) => {
          const isBad = isBelowThreshold(subject.mean, threshold);
          const delta = calculateTrendDelta(subject.termHistory);

          return (
            <Link key={subject.id} to={`/subject/${subject.id}`} className="ud-bar">
              <span className="ud-rank">
                <BdiNumber value={index + 1} />
              </span>
              <span className="ud-bn">{tCourseName(subject.name, lang)}</span>
              <span className="ud-track">
                <span
                  className={`ud-fill${isBad ? ' is-bad' : ''}`}
                  style={{ width: `${(subject.mean / 5) * 100}%` }}
                />
                <span
                  className="ud-mark"
                  style={{ insetInlineStart: `${(levelAverage / 5) * 100}%` }}
                />
                <span
                  className="ud-mark is-thr"
                  style={{ insetInlineStart: `${(threshold / 5) * 100}%` }}
                />
              </span>
              <span className="ud-bv">
                <BdiNumber value={formatScore(subject.mean)} />
                {subject.termHistory.length >= 2 ? (
                  <span
                    className={`ud-delta-mini ${
                      delta >= 0.05 ? 'is-up' : delta <= -0.05 ? 'is-down' : 'is-flat'
                    }`}
                  >
                    <BdiNumber value={formatDelta(delta)} />
                  </span>
                ) : null}
                {isBad ? <b className="ud-tag">{t.alertTag}</b> : null}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
