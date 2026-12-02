import { BdiNumber } from '@/components/common/BdiNumber';
import { useSurvey } from '@/context/SurveyContext';
import { tQuestionText, tSectionName } from '@/i18n/dataTranslations';
import type { Section } from '@/types/survey';
import { formatScore } from '@/utils/formatters';
import { LikertDistribution } from './LikertDistribution';

interface SectionCardsProps {
  sections: Section[];
}

export function SectionCards({ sections }: SectionCardsProps) {
  const { lang, t } = useSurvey();
  const isOddCount = sections.length % 2 === 1;

  return (
    <div className="ud-two">
      {sections.map((section, idx) => {
        const spanFull = isOddCount && idx === sections.length - 1;
        return (
          <section
            key={section.id}
            className={`ud-panel${spanFull ? ' ud-panel-span-full' : ''}`}
          >
            <div className="ud-sech">
              <h2 className="ud-h">
                {tSectionName(section.id, section.name, lang)}
              </h2>
              <span className="ud-pill">
                {t.sectionPillAvg} <BdiNumber value={formatScore(section.mean)} />
              </span>
            </div>
            {section.questions.map((question) => (
              <div key={question.text} className="ud-q">
                <div className="ud-qt">
                  <span>{tQuestionText(question.text, lang)}</span>
                  <b>
                    <BdiNumber value={formatScore(question.mean)} />
                  </b>
                </div>
                <LikertDistribution counts={question.counts} />
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
