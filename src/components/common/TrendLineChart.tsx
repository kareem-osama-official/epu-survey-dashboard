import { mergeSort } from '@/algorithms';
import { tTermName } from '@/i18n/dataTranslations';
import type { Language } from '@/types/survey';
import { formatScore } from '@/utils/formatters';
import { BdiNumber } from './BdiNumber';

export interface TrendSeries {
  id: string;
  label: string;
  color: string;
  points: Array<{ term: string; mean: number }>;
}

interface TrendLineChartProps {
  series: TrendSeries[];
  threshold: number;
  lang: Language;
  thresholdLabel: string;
  ariaLabel: string;
}

interface PlacedBadge {
  seriesId: string;
  color: string;
  x: number;
  dotY: number;
  labelY: number;
  text: string;
}

function resolveBadgePositions(
  termIndex: number,
  series: TrendSeries[],
  x: number,
  yOf: (val: number) => number,
  minY: number,
  maxY: number
): PlacedBadge[] {
  /** فرز عناصر الشارات (Objects) بـ mergeSort للحفاظ على استقرار ترتيب السلاسل المتداخلة. */
  const filtered = series
    .map((s) => {
      const pt = s.points[termIndex];
      if (!pt) return null;
      const dotY = yOf(pt.mean);
      return {
        seriesId: s.id,
        color: s.color,
        x,
        dotY,
        labelY: Math.max(minY + 12, dotY - 14),
        text: formatScore(pt.mean),
      };
    })
    .filter((item): item is PlacedBadge => item !== null);
  const items: PlacedBadge[] = mergeSort(filtered, (a, b) => a.labelY - b.labelY);

  const minGap = 19;
  for (let i = 1; i < items.length; i++) {
    const prev = items[i - 1];
    const curr = items[i];
    if (prev && curr && curr.labelY - prev.labelY < minGap) {
      curr.labelY = prev.labelY + minGap;
    }
  }

  for (let i = items.length - 1; i >= 0; i--) {
    const curr = items[i];
    if (curr && curr.labelY > maxY - 8) {
      curr.labelY = maxY - 8;
      if (i > 0) {
        const prev = items[i - 1];
        if (prev && curr.labelY - prev.labelY < minGap) {
          prev.labelY = curr.labelY - minGap;
        }
      }
    }
  }

  return items;
}

export function TrendLineChart({
  series,
  threshold,
  lang,
  thresholdLabel,
  ariaLabel,
}: TrendLineChartProps) {
  const width = 760;
  const height = 250;
  const axisLeft = 64;
  const axisRight = width - 74;
  const plotStart = axisLeft + 52;
  const plotEnd = axisRight - 52;
  const padTop = 26;
  const padBottom = 38;
  const innerH = height - padTop - padBottom;

  const terms = series[0]?.points.map((p) => p.term) ?? [];
  if (terms.length === 0) return null;

  const minVal = 1.5;
  const maxVal = 5.0;
  const yOf = (val: number) =>
    padTop + ((maxVal - Math.min(maxVal, Math.max(minVal, val))) / (maxVal - minVal)) * innerH;
  const xOf = (idx: number) =>
    terms.length === 1
      ? (plotStart + plotEnd) / 2
      : plotStart + (idx / (terms.length - 1)) * (plotEnd - plotStart);

  const thrY = yOf(threshold);

  return (
    <div className="ud-trend-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="ud-trend-svg"
        role="img"
        aria-label={ariaLabel}
      >
        {/* خطوط الشبكة الأفقية */}
        {[2, 3, 4, 5].map((tick) => {
          const y = yOf(tick);
          return (
            <g key={tick}>
              <line x1={axisLeft} y1={y} x2={axisRight} y2={y} className="ud-trend-grid" />
              <text
                x={axisLeft - 10}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                className="ud-trend-tick"
              >
                {tick}.0
              </text>
            </g>
          );
        })}

        {/* خط حد التنبيه + شارة القيمة في الهامش الخارجي لتجنب أي تداخل */}
        <line
          x1={axisLeft}
          y1={thrY}
          x2={axisRight}
          y2={thrY}
          className="ud-trend-thr"
        />
        <g aria-label={`${thresholdLabel} ${threshold.toFixed(2)}`}>
          <rect
            x={axisRight + 6}
            y={thrY - 10}
            width={46}
            height={20}
            rx={6}
            className="ud-trend-thr-pill"
          />
          <text
            x={axisRight + 29}
            y={thrY + 3.5}
            textAnchor="middle"
            className="ud-trend-pill-text"
          >
            {threshold.toFixed(2)}
          </text>
        </g>

        {/* تسميات الفصول */}
        {terms.map((term, idx) => (
          <text
            key={term}
            x={xOf(idx)}
            y={height - 10}
            textAnchor="middle"
            className="ud-trend-term"
          >
            {tTermName(term, lang)}
          </text>
        ))}

        {/* المسارات والنقاط */}
        {series.map((s) => {
          const pathD = s.points
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(idx)} ${yOf(p.mean)}`)
            .join(' ');
          return (
            <g key={s.id}>
              <path
                d={pathD}
                fill="none"
                stroke={s.color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {s.points.map((p, idx) => (
                <circle
                  key={`${s.id}-${p.term}`}
                  cx={xOf(idx)}
                  cy={yOf(p.mean)}
                  r={5.5}
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth={2}
                />
              ))}
            </g>
          );
        })}

        {/* شارات القيم مفصولة بدون تداخل */}
        {terms.map((term, termIdx) => {
          const badges = resolveBadgePositions(
            termIdx,
            series,
            xOf(termIdx),
            yOf,
            padTop,
            height - padBottom
          );
          return (
            <g key={`badges-${term}`}>
              {badges.map((b) => (
                <g key={b.seriesId}>
                  <rect
                    x={b.x - 20}
                    y={b.labelY - 10}
                    width={40}
                    height={17}
                    rx={6}
                    fill={b.color}
                  />
                  <text
                    x={b.x}
                    y={b.labelY + 2}
                    textAnchor="middle"
                    className="ud-trend-pill-text"
                  >
                    {b.text}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
      </svg>

      {series.length > 1 ? (
        <div className="ud-radar-legend">
          {series.map((s) => (
            <span key={s.id} className="ud-radar-leg-item">
              <i style={{ backgroundColor: s.color }} />
              {s.label} (<BdiNumber value={formatScore(s.points[s.points.length - 1]?.mean ?? 0)} />)
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
