import { BdiNumber } from '@/components/common/BdiNumber';
import { useSurvey } from '@/context/SurveyContext';
import { LIKERT_SCALE_BY_LANG } from '@/i18n/translations';

interface LikertDistributionProps {
  counts: number[];
}

export function LikertDistribution({ counts }: LikertDistributionProps) {
  const { lang } = useSurvey();
  const scale = LIKERT_SCALE_BY_LANG[lang];
  const total = counts.reduce((acc, count) => acc + count, 0);
  const sep = lang === 'en' ? ', ' : '، ';
  const ariaLabel = scale
    .map((label, index) => `${label} ${counts[index] ?? 0}`)
    .join(sep);

  return (
    <div>
      <div className="ud-stack" role="img" aria-label={ariaLabel}>
        {counts.map((count, index) => {
          const width = total > 0 ? (count / total) * 100 : 0;
          return (
            <span
              key={index}
              className={`ud-seg s${index}`}
              style={{ width: `${width}%` }}
            />
          );
        })}
      </div>
      <div className="ud-legend">
        {counts.map((count, index) => (
          <span key={index}>
            <i className={`ud-dot s${index}`} />
            {scale[index] ?? ''}{' '}
            <b>
              <BdiNumber value={count} />
            </b>
          </span>
        ))}
      </div>
    </div>
  );
}
