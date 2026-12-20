/** 환경 측정값 한 건 (GET /api/cultivation-plans/{planId}/environment-history) */
export interface EnvironmentReading {
  environmentHistoryId: number;
  planId: number;
  measuredAt: string;
  temperature: number | null;
  humidity: number | null;
  co2: number | null;
  radiation: number | null;
  light: number | null;
  soilTemperature: number | null;
  soilMoisture: number | null;
  soilEc: number | null;
  soilPh: number | null;
}

export type MeasurementKey = Exclude<keyof EnvironmentReading, 'environmentHistoryId' | 'planId' | 'measuredAt'>;

export interface Measurement {
  key: MeasurementKey;
  label: string;
  unit: string;
  /** 공기(air) · 배지(substrate) */
  group: 'air' | 'substrate';
}

/** 측정 항목. 화면의 카드·그래프·표가 모두 이 순서를 따른다. */
export const MEASUREMENTS: Measurement[] = [
  { key: 'temperature', label: '온도', unit: '°C', group: 'air' },
  { key: 'humidity', label: '습도', unit: '%RH', group: 'air' },
  { key: 'co2', label: '이산화탄소', unit: 'ppm', group: 'air' },
  { key: 'radiation', label: '일사량', unit: 'W/m²', group: 'air' },
  { key: 'light', label: '광량', unit: 'μmol/m²/s', group: 'air' },
  { key: 'soilTemperature', label: '배지 온도', unit: '°C', group: 'substrate' },
  { key: 'soilMoisture', label: '배지 수분', unit: '%', group: 'substrate' },
  { key: 'soilEc', label: '배지 EC', unit: 'mS/cm', group: 'substrate' },
  { key: 'soilPh', label: '배지 pH', unit: 'pH', group: 'substrate' },
];

export type IssueStatus = '발생' | '조치중' | '조치 완료';

export const ISSUE_STATUSES: IssueStatus[] = ['발생', '조치중', '조치 완료'];

export interface IssueFilters {
  planId: string;
  /** 'all' | IssueStatus */
  issueStatus: string;
}

/** 환경 이슈 (GET /api/environment-issues) */
export interface EnvironmentIssue {
  issueId: number;
  planId: number;
  planName: string | null;
  greenhouseName: string | null;
  issueType: string | null;
  issueMessage: string | null;
  issueValue: number | null;
  issueStatus: IssueStatus | null;
  occurredAt: string | null;
  actionContent: string | null;
}

/** 상태별 배지 색 */
export const issueTone = (status: string | null) => (status === '조치 완료' ? 'success' : status === '조치중' ? 'warning' : 'danger');
