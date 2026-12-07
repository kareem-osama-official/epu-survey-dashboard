import { useState } from 'react';
import { BdiNumber } from '@/components/common/BdiNumber';
import { CustomSelect } from '@/components/common/CustomSelect';
import { RadarChart } from '@/components/common/RadarChart';
import { TrendLineChart } from '@/components/common/TrendLineChart';
import { useSurvey } from '@/context/SurveyContext';
import { SECTIONS_TEMPLATE } from '@/data/constants';
import {
  tCourseName,
  tInstructorName,
  tSectionName,
  tSectionShortName,
} from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import type { Subject } from '@/types/survey';
import { calcParticipationRate, formatScore } from '@/utils/formatters';
import {
  calculatePolarizationIndex,
  calculateSubjectStdDev,
} from '@/utils/statistics';
import { getCollegeName } from '@/utils/surveyHelpers';

const SERIES_COLORS = ['#1456a8', '#d92d3a', '#0d9488'] as const;

export function ComparePage() {
  const { accessibleSubjects, getSubjectById, settings, lang, t } = useSurvey();

  const defaultA = accessibleSubjects[0]?.id ?? '';
  const defaultB =
    accessibleSubjects.find((s) => s.id !== defaultA && s.mean < settings.threshold)?.id ??
    accessibleSubjects[1]?.id ??
    '';

  const [selectedIds, setSelectedIds] = useState<[string, string, string]>([
    defaultA,
    defaultB,
    '',
  ]);

  // إزالة التكرار تلقائيًا مع الحفاظ على الترتيب واسترجاع كل مقرر عبر البحث الثنائي
  const uniquePickedIds = Array.from(new Set(selectedIds.filter(Boolean)));
  const pickedSubjects: Subject[] = uniquePickedIds
    .map((id) => getSubjectById(id))
    .filter((s): s is Subject => Boolean(s));

  const radarAxes = SECTIONS_TEMPLATE.map((s) =>
    tSectionShortName(s.id, s.name, lang)
  );
  const radarSeries = pickedSubjects.map((sub, idx) => ({
    id: `${idx}-${sub.id}`,
    label: tCourseName(sub.name, lang),
    color: SERIES_COLORS[idx % SERIES_COLORS.length]!,
    values: SECTIONS_TEMPLATE.map((tpl) => {
      const found = sub.sections.find((sec) => sec.id === tpl.id);
      return found ? Number(found.mean.toFixed(2)) : 0;
    }),
  }));

  const trendSeries = pickedSubjects
    .filter((s) => s.termHistory.length >= 2)
    .map((sub, idx) => ({
      id: `${idx}-${sub.id}`,
      label: tCourseName(sub.name, lang),
      color: SERIES_COLORS[idx % SERIES_COLORS.length]!,
      points: sub.termHistory,
    }));

  const updateSlot = (slotIndex: 0 | 1 | 2, value: string) => {
    setSelectedIds((prev) => {
      const next: [string, string, string] = [...prev];
      next[slotIndex] = value;
      return next;
    });
  };

  const slotLabels = [t.compareSlot1, t.compareSlot2, t.compareSlot3];
  const levels = LEVELS_BY_LANG[lang];

  const courseOptions = accessibleSubjects.map((s) => ({
    value: s.id,
    label: `${tCourseName(s.name, lang)} (${getCollegeName(s.college, lang)} · ${formatScore(s.mean)})`,
  }));

  return (
    <>
      <section className="ud-panel ud-gap">
        <h2 className="ud-h">{t.compareTitle}</h2>
        <p className="ud-p">{t.compareSub}</p>

        <div className="ud-compare-selectors">
          {([0, 1, 2] as const).map((slot) => {
            const opts =
              slot === 2
                ? [{ value: '', label: t.compareNone }, ...courseOptions]
                : courseOptions;

            return (
              <div key={slot} className="ud-field">
                <span>{slotLabels[slot]}</span>
                <CustomSelect
                  value={selectedIds[slot]}
                  options={opts}
                  onChange={(val) => updateSlot(slot, val)}
                  ariaLabel={slotLabels[slot] ?? t.compareTitle}
                />
              </div>
            );
          })}
        </div>
      </section>

      {pickedSubjects.length >= 2 ? (
        <>
          <div className="ud-two">
            <section className="ud-panel">
              <h2 className="ud-h">{t.radarTitle}</h2>
              <p className="ud-p">{t.radarSub}</p>
              <RadarChart
                axes={radarAxes}
                series={radarSeries}
                lang={lang}
                ariaLabel={t.radarTitle}
              />
            </section>

            <section className="ud-panel">
              <h2 className="ud-h">{t.compareTrendTitle}</h2>
              <p className="ud-p">{t.compareTrendSub}</p>
              {trendSeries.length > 0 ? (
                <TrendLineChart
                  series={trendSeries}
                  threshold={settings.threshold}
                  lang={lang}
                  thresholdLabel={t.thresholdLineLegend}
                  ariaLabel={t.compareTrendTitle}
                />
              ) : (
                <p className="ud-p">{t.noMultiTermData}</p>
              )}
            </section>
          </div>

          <section className="ud-panel">
            <h2 className="ud-h">{t.compareTableTitle}</h2>
            <div className="ud-heatmap-wrap">
              <table className="ud-compare-table">
                <thead>
                  <tr>
                    <th>{t.metricCol}</th>
                    {pickedSubjects.map((sub, idx) => (
                      <th
                        key={`${idx}-${sub.id}`}
                        style={{ color: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                      >
                        {tCourseName(sub.name, lang)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>{t.collegeLevelRow}</th>
                    {pickedSubjects.map((sub, idx) => (
                      <td key={`${idx}-${sub.id}`}>
                        {getCollegeName(sub.college, lang)} · {levels[sub.level] ?? ''}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>{t.instructorRow}</th>
                    {pickedSubjects.map((sub, idx) => (
                      <td key={`${idx}-${sub.id}`}>
                        {tInstructorName(sub.instructor, lang)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>{t.overallMeanRow}</th>
                    {pickedSubjects.map((sub, idx) => (
                      <td key={`${idx}-${sub.id}`}>
                        <b className={sub.mean < settings.threshold ? 'ud-text-bad' : ''}>
                          <BdiNumber value={formatScore(sub.mean)} /> {t.outOf5}
                        </b>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>{t.participationRow}</th>
                    {pickedSubjects.map((sub, idx) => (
                      <td key={`${idx}-${sub.id}`}>
                        <BdiNumber
                          value={calcParticipationRate(sub.respondents, sub.enrolled) === null
                            ? '—'
                            : `${calcParticipationRate(sub.respondents, sub.enrolled)}%`}
                        />{' '}
                        (<BdiNumber value={sub.respondents} />/
                        <BdiNumber value={sub.enrolled ?? '—'} />)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>{t.polarizationRow}</th>
                    {pickedSubjects.map((sub, idx) => {
                      const pol = calculatePolarizationIndex(calculateSubjectStdDev(sub));
                      return (
                        <td key={`${idx}-${sub.id}`}>
                          <BdiNumber value={`${pol}%`} />
                        </td>
                      );
                    })}
                  </tr>
                  {SECTIONS_TEMPLATE.map((tpl) => (
                    <tr key={tpl.id}>
                      <th>{tSectionName(tpl.id, tpl.name, lang)}</th>
                      {pickedSubjects.map((sub, idx) => {
                        const sec = sub.sections.find((s) => s.id === tpl.id);
                        return (
                          <td key={`${idx}-${sub.id}`}>
                            {sec ? <BdiNumber value={formatScore(sec.mean)} /> : t.notIncluded}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="ud-panel">
          <p className="ud-p">{t.pickAtLeastTwo}</p>
        </section>
      )}
    </>
  );
}
