import { Badge } from '../../../shared/components/Krds';
import { dateTime } from '../../../shared/utils/date';
import { MEASUREMENTS, type EnvironmentReading, type Measurement, type MeasurementKey } from '../types';

const ICONS: Record<MeasurementKey, string[]> = {
  temperature: ['M14 14.76V3.5a2 2 0 0 0-4 0v11.26a4 4 0 1 0 4 0Z'],
  humidity: ['M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z'],
  co2: ['M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z'],
  radiation: [
    'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z',
    'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41',
  ],
  light: [
    'M12 3v3M5.6 5.6l2.1 2.1M3 12h3M18 12h3M16.3 7.7l2.1-2.1M8 14a4 4 0 1 1 8 0c0 1.6-1 2.6-1.5 3.5H9.5C9 16.6 8 15.6 8 14Z',
    'M10 21h4',
  ],
  soilTemperature: ['M14 14.76V3.5a2 2 0 0 0-4 0v11.26a4 4 0 1 0 4 0Z'],
  soilMoisture: ['M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z'],
  soilEc: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'],
  soilPh: ['M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3'],
};

/** 배경 온실 그림 (장식) */
function GreenhouseBackground() {
  return (
    <svg className="env-gh-bg" viewBox="0 0 1200 220" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M80 185V92c0-42 64-72 160-72h720c96 0 160 30 160 72v93" stroke="#1f7a4c" strokeOpacity="0.14" strokeWidth="2" />
      <path
        d="M80 96h1040M240 20v165M420 20v165M600 20v165M780 20v165M960 20v165"
        stroke="#1f7a4c"
        strokeOpacity="0.09"
        strokeWidth="1.5"
      />
      <path
        d="M140 62c60-18 120 18 180 0s120 18 180 0 120 18 180 0 120 18 180 0 120 18 180 0"
        stroke="#2563eb"
        strokeOpacity="0.11"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />
      <circle cx="1040" cy="48" r="18" stroke="#d97706" strokeOpacity="0.18" strokeWidth="1.5" />
      <path d="M60 190h1080M90 204h1020" stroke="#b46914" strokeOpacity="0.16" strokeWidth="2" strokeDasharray="10 6" />
    </svg>
  );
}

function MetricCard({ field, value }: { field: Measurement; value: number | null | undefined }) {
  const empty = value === null || value === undefined;
  return (
    <div className={`env-kpi-card ${field.group === 'air' ? 'is-air' : 'is-sub'}`}>
      <div className="env-kpi-top">
        <svg
          className="env-kpi-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {ICONS[field.key].map(d => (
            <path key={d} d={d} />
          ))}
        </svg>
        <span className="env-kpi-label">{field.label}</span>
      </div>
      <strong className={`env-kpi-value${empty ? ' is-empty' : ''}`}>
        {empty ? (
          '미측정'
        ) : (
          <>
            {value}
            <small>{field.unit}</small>
          </>
        )}
      </strong>
    </div>
  );
}

/** 최근 측정 현황 카드 (공기 5종 · 배지 4종) */
export function LatestReadings({ latest }: { latest: EnvironmentReading | null }) {
  if (!latest) {
    return (
      <section className="panel env-latest-panel" aria-label="최근 측정 현황">
        <div className="panel-head">
          <div className="panel-head-title">
            <h2>최근 측정 현황</h2>
          </div>
          <span className="counter">측정 기록 없음</span>
        </div>
        <div className="panel-body">
          <p className="empty">최근 측정된 환경 데이터가 없습니다.</p>
        </div>
      </section>
    );
  }

  const cards = (group: Measurement['group']) =>
    MEASUREMENTS.filter(field => field.group === group).map(field => (
      <MetricCard key={field.key} field={field} value={latest[field.key]} />
    ));

  return (
    <section className="panel env-latest-panel is-svg-iot" aria-label="최근 측정 현황">
      <div className="panel-head">
        <div className="panel-head-title">
          <h2>최근 측정 현황</h2>
          <Badge tone="success" className="iot-live-pill">
            <span className="iot-live-dot" aria-hidden="true" />
            실시간 센서
          </Badge>
        </div>
        <span className="counter">기준 시각 {dateTime(latest.measuredAt, '-')}</span>
      </div>
      <div className="panel-body env-kpi-groups">
        <GreenhouseBackground />
        <div className="env-kpi-grid cols-5">{cards('air')}</div>
        <div className="env-kpi-grid cols-4">{cards('substrate')}</div>
      </div>
    </section>
  );
}
