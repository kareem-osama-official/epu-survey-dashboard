import { DEFAULT_ALERT_THRESHOLD } from '@/data/constants';
import { formatScore } from '@/utils/formatters';
import { isBelowThreshold } from '@/utils/surveyHelpers';
import { BdiNumber } from './BdiNumber';

interface GaugeProps {
  value: number;
  threshold?: number;
  size?: number;
  label?: string;
}

const CIRCLE_RADIUS = 15.9155;

export function Gauge({
  value,
  threshold = DEFAULT_ALERT_THRESHOLD,
  size = 72,
  label,
}: GaugeProps) {
  const percentage = Math.min(100, Math.max(0, (value / 5) * 100));
  const isBad = isBelowThreshold(value, threshold);

  return (
    <div
      className={`ud-gauge${isBad ? ' is-bad' : ''}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r={CIRCLE_RADIUS} className="ud-g-bg" />
        <circle
          cx="18"
          cy="18"
          r={CIRCLE_RADIUS}
          className="ud-g-fg"
          strokeDasharray={`${percentage} ${100 - percentage}`}
          transform="rotate(-90 18 18)"
        />
      </svg>
      <div className="ud-g-t">
        <b>
          <BdiNumber value={formatScore(value)} />
        </b>
        {label ? <small>{label}</small> : null}
      </div>
    </div>
  );
}
