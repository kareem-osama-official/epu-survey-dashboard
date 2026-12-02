import { BdiNumber } from '@/components/common/BdiNumber';
import { useSurvey } from '@/context/SurveyContext';
import type { Subject } from '@/types/survey';
import { SubjectCard } from './SubjectCard';

interface SubjectGridProps {
  subjects: Subject[];
}

export function SubjectGrid({ subjects }: SubjectGridProps) {
  const { t } = useSurvey();

  return (
    <>
      <div className="ud-sech ud-gap">
        <h2 className="ud-h">
          {t.coursesHeading} (<BdiNumber value={subjects.length} />)
        </h2>
        <span className="ud-p">{t.coursesSubtitle}</span>
      </div>

      <section className="ud-grid">
        {subjects.map((subject) => (
          <SubjectCard key={subject.id} subject={subject} />
        ))}
      </section>
    </>
  );
}
