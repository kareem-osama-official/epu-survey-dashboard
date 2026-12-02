import { BdiNumber } from '@/components/common/BdiNumber';
import { useSurvey } from '@/context/SurveyContext';
import { tSectionName } from '@/i18n/dataTranslations';
import type { Section } from '@/types/survey';
import { formatScore } from '@/utils/formatters';
import { isBelowThreshold } from '@/utils/surveyHelpers';

interface SectionBreakdownProps {
  sections: Section[];
}

export function SectionBreakdown({ sections }: SectionBreakdownProps) {
  const { settings, lang, t } = useSurvey();

  return (
    <section className="ud-panel">
      <h2 className="ud-h">{t.sectionAvgTitle}</h2>
      <div className="ud-bars">
        {sections.map((section) => {
          const isBad = isBelowThreshold(section.mean, settings.threshold);
          return (
            <div key={section.id} className="ud-bar is-static">
              <span className="ud-bn">
                {tSectionName(section.id, section.name, lang)}
              </span>
              <span className="ud-track">
                <span
                  className={`ud-fill${isBad ? ' is-bad' : ''}`}
                  style={{ width: `${(section.mean / 5) * 100}%` }}
                />
                <span
                  className="ud-mark is-thr"
                  style={{ insetInlineStart: `${(settings.threshold / 5) * 100}%` }}
                />
              </span>
              <span className="ud-bv">
                <BdiNumber value={formatScore(section.mean)} />
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
