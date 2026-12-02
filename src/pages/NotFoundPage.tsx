import { Link } from 'react-router-dom';
import { useSurvey } from '@/context/SurveyContext';

export function NotFoundPage() {
  const { t } = useSurvey();

  return (
    <section className="ud-panel ud-not-found">
      <h2 className="ud-h">{t.notFoundTitle}</h2>
      <p className="ud-p">{t.notFoundBody}</p>
      <Link to="/" className="ud-btn is-dark">
        {t.backHomeBtn}
      </Link>
    </section>
  );
}
