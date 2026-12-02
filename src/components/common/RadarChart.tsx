import type { Language } from '@/types/survey';

export interface RadarSeries {
  id: string;
  label: string;
  color: string;
  values: number[];
}

interface RadarChartProps {
  axes: string[];
  series: RadarSeries[];
  lang: Language;
  ariaLabel: string;
}

export function RadarChart({ axes, series, lang, ariaLabel }: RadarChartProps) {
  const width = 460;
  const height = 350;
  const cx = width / 2;
  const cy = height / 2 + 6;
  const maxRadius = 96;
  const levels = [1, 2, 3, 4, 5];
  const count = axes.length;
  const isRtl = lang === 'ar';

  if (count < 3) {
    return null;
  }

  const getAngle = (axisIndex: number) =>
    (Math.PI * 2 * axisIndex) / count - Math.PI / 2;

  const getPoint = (axisIndex: number, value: number): [number, number] => {
    const angle = getAngle(axisIndex);
    const radius = (Math.min(5, Math.max(0, value)) / 5) * maxRadius;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  };

  const getLabelCoords = (axisIndex: number) => {
    const angle = getAngle(axisIndex);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const labelRadius = maxRadius + 24;
    const x = cx + labelRadius * cos;
    const y = cy + labelRadius * sin;

    // توجيه ذكي للمحاذاة حسب الاتجاه RTL/LTR عشان النص عمره ما يدخل جوا المضلع
    let anchor: 'start' | 'middle' | 'end' = 'middle';
    if (cos > 0.25) {
      anchor = isRtl ? 'end' : 'start';
    } else if (cos < -0.25) {
      anchor = isRtl ? 'start' : 'end';
    }

    const dy = sin < -0.7 ? -6 : sin > 0.7 ? 12 : 4;
    return { x, y: y + dy, anchor };
  };

  return (
    <div className="ud-radar-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="ud-radar-svg"
        role="img"
        aria-label={ariaLabel}
      >
        {levels.map((lvl) => {
          const pts = axes
            .map((_, idx) => getPoint(idx, lvl).join(','))
            .join(' ');
          return <polygon key={lvl} points={pts} className="ud-radar-grid" />;
        })}

        {axes.map((label, idx) => {
          const [x, y] = getPoint(idx, 5);
          const pos = getLabelCoords(idx);
          return (
            <g key={label}>
              <line x1={cx} y1={cy} x2={x} y2={y} className="ud-radar-axis" />
              <text
                x={pos.x}
                y={pos.y}
                textAnchor={pos.anchor}
                className="ud-radar-label"
              >
                {label}
              </text>
            </g>
          );
        })}

        {series.map((item) => {
          const points = item.values
            .map((val, idx) => getPoint(idx, val).join(','))
            .join(' ');
          return (
            <g key={item.id}>
              <polygon
                points={points}
                fill={item.color}
                fillOpacity={0.16}
                stroke={item.color}
                strokeWidth={2.4}
              />
              {item.values.map((val, idx) => {
                const [px, py] = getPoint(idx, val);
                return (
                  <circle
                    key={idx}
                    cx={px}
                    cy={py}
                    r={4}
                    fill={item.color}
                    stroke="#fff"
                    strokeWidth={1.5}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      <div className="ud-radar-legend">
        {series.map((item) => (
          <span key={item.id} className="ud-radar-leg-item">
            <i style={{ backgroundColor: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
