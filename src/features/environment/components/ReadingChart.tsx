import { Badge } from '../../../shared/components/Krds';
import { dateOnly, dateTime, todayIso } from '../../../shared/utils/date';
import type { DateRange } from '../../../shared/components/DatePicker';
import type { EnvironmentReading, Measurement } from '../types';

// 그래프 크기 (SVG 좌표)
const WIDTH = 1080;
const HEIGHT = 230;
const PAD = { left: 48, right: 20, top: 16, bottom: 28 };
const PLOT_WIDTH = WIDTH - PAD.left - PAD.right;
const PLOT_HEIGHT = HEIGHT - PAD.top - PAD.bottom;
const COLOR = '#1f7a4c';

interface Props {
  readings: EnvironmentReading[];
  field: Measurement;
  range: DateRange;
}

/**
 * 측정 항목 하나의 추이 그래프.
 * 기간을 고르지 않았으면 오늘(오늘 기록이 없으면 마지막 측정일) 하루만 그린다.
 */
export function ReadingChart({ readings, field, range }: Props) {
  const hasRange = Boolean(range.from || range.to);
  const sorted = [...readings].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  const today = todayIso();
  const targetDate = hasRange ? '' : sorted.some(row => dateOnly(row.measuredAt) === today) ? today : dateOnly(sorted.at(-1)?.measuredAt);
  const scoped = targetDate ? sorted.filter(row => dateOnly(row.measuredAt) === targetDate) : sorted;
  const points = scoped.filter(row => row[field.key] !== null && row[field.key] !== undefined);

  const scopeLabel = targetDate
    ? `${targetDate === today ? `오늘 ${targetDate}` : targetDate} · 측정 이력`
    : hasRange
      ? `${range.from || '시작'} ~ ${range.to || '종료'} · 측정 이력`
      : '전체 기간 · 측정 이력';

  return (
    <>
      <div className="env-chart-toolbar">
        <div className="env-chart-meta">
          <Badge tone="information" className="env-chart-badge">{field.unit === 'pH' ? field.label : `${field.label} (${field.unit})`}</Badge>
          <span className="counter">
            {scopeLabel} · 총 {points.length}건
          </span>
        </div>
      </div>
      <div className="panel-body env-chart-body">
        {points.length ? (
          <LineChart points={points} field={field} singleDay={Boolean(targetDate)} />
        ) : (
          <p className="empty" style={{ padding: 20 }}>
            그래프에 표시할 측정값이 없습니다.
          </p>
        )}
      </div>
    </>
  );
}

function LineChart({ points, field, singleDay }: { points: EnvironmentReading[]; field: Measurement; singleDay: boolean }) {
  const values = points.map(row => Number(row[field.key]));
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }

  const xAt = (index: number) => (points.length === 1 ? PAD.left + PLOT_WIDTH / 2 : PAD.left + (index / (points.length - 1)) * PLOT_WIDTH);
  const yAt = (value: number) => PAD.top + PLOT_HEIGHT - ((value - min) / (max - min)) * PLOT_HEIGHT;
  const coords = points.map((row, index) => ({ x: xAt(index), y: yAt(Number(row[field.key])), row }));
  const line = coords.map(point => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
  const bottom = (PAD.top + PLOT_HEIGHT).toFixed(1);
  const area = `${coords[0].x.toFixed(1)},${bottom} ${line} ${coords.at(-1)!.x.toFixed(1)},${bottom}`;

  const sameDay = singleDay || dateOnly(points[0].measuredAt) === dateOnly(points.at(-1)!.measuredAt);
  const ticks = [...new Set([0, 0.25, 0.5, 0.75, 1].map(ratio => Math.round((points.length - 1) * ratio)))];
  const tooltip = (row: EnvironmentReading) => `${dateTime(row.measuredAt, '-')} : ${row[field.key]} ${field.unit}`;

  return (
    <svg className="chart-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${field.label} 추이 그래프`}>
      <defs>
        <linearGradient id="envAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={COLOR} stopOpacity="0.22" />
          <stop offset="100%" stopColor={COLOR} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {[min, (min + max) / 2, max].map((value, index) => (
        <g key={index}>
          <line
            x1={PAD.left}
            y1={yAt(value)}
            x2={WIDTH - PAD.right}
            y2={yAt(value)}
            stroke="#e1eae5"
            strokeDasharray={index === 0 ? 'none' : '3 3'}
          />
          <text x={PAD.left - 8} y={yAt(value) + 4} textAnchor="end" fontSize="11" fill="#64748b">
            {value.toFixed(1)}
          </text>
        </g>
      ))}
      <polygon fill="url(#envAreaGrad)" points={area} />
      <polyline fill="none" stroke={COLOR} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" points={line} />
      {coords.map((point, index) =>
        index === coords.length - 1 ? (
          <g key={index}>
            <circle cx={point.x} cy={point.y} r="7" fill="rgba(31,122,76,0.16)" />
            <circle cx={point.x} cy={point.y} r="4.2" fill={COLOR} stroke="#ffffff" strokeWidth="1.5">
              <title>{tooltip(point.row)}</title>
            </circle>
          </g>
        ) : (
          <circle key={index} cx={point.x} cy={point.y} r="3.6" fill="#ffffff" stroke={COLOR} strokeWidth="2">
            <title>{tooltip(point.row)}</title>
          </circle>
        ),
      )}
      {ticks.map(index => (
        <text
          key={index}
          x={xAt(index)}
          y={HEIGHT - 7}
          textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
          fontSize="11"
          fill="#64748b"
        >
          {sameDay ? dateTime(points[index].measuredAt).slice(11, 16) : dateTime(points[index].measuredAt).slice(5)}
        </text>
      ))}
    </svg>
  );
}
