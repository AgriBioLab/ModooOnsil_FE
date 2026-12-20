import { useCallback, useEffect, useMemo, useState } from 'react';
import { CardTable, type Column } from '../../../shared/components/CardTable';
import { DateRangePicker, type DateRange } from '../../../shared/components/DatePicker';
import { Pagination } from '../../../shared/components/Pagination';
import { useToast } from '../../../shared/components/toast';
import { Page } from '../../../shared/layouts/Page';
import { dateTime } from '../../../shared/utils/date';
import { useRequestOrder } from '../../../shared/utils/useRequestOrder';
import { fetchPlans } from '../../cultivation/plan/api';
import type { PlanSummary } from '../../cultivation/plan/types';
import { fetchGreenhouses } from '../../greenhouse/api';
import { fetchLatestReading, fetchReadings } from '../api';
import { LatestReadings } from '../components/LatestReadings';
import { ReadingChart } from '../components/ReadingChart';
import { MEASUREMENTS, type EnvironmentReading, type MeasurementKey } from '../types';

const PAGE_SIZE = 7;
const NO_RANGE: DateRange = { from: '', to: '' };

interface House {
  greenhouseId: number;
  greenhouseName: string;
}

interface History {
  latest: EnvironmentReading | null;
  /** 최신순 */
  rows: EnvironmentReading[];
}

const EMPTY_HISTORY: History = { latest: null, rows: [] };

/** 측정 목록 표의 칸. firstNumber는 이 쪽 첫 줄의 번호(최신이 가장 큰 번호). */
const readingColumns = (firstNumber: number): Column<EnvironmentReading>[] => [
  { header: '번호', hideOnCard: true, cell: (_, index) => firstNumber - index },
  { header: '측정일시', cell: reading => dateTime(reading.measuredAt, '-') },
  ...MEASUREMENTS.map(item => ({
    header: `${item.label}(${item.unit})`,
    className: 'tnum',
    cell: (reading: EnvironmentReading) => reading[item.key] ?? '미측정',
  })),
];

/** 온실 목록이 비어 있으면 작기계획에 적힌 온실로 대신한다. */
function housesFrom(greenhouses: House[], plans: PlanSummary[]): House[] {
  if (greenhouses.length || !plans.length) return greenhouses;
  const byId = new Map<number, House>();
  for (const plan of plans) {
    if (plan.greenhouseId != null && !byId.has(plan.greenhouseId)) {
      byId.set(plan.greenhouseId, { greenhouseId: plan.greenhouseId, greenhouseName: plan.greenhouseName || `온실 #${plan.greenhouseId}` });
    }
  }
  return [...byId.values()];
}

/** 작기계획이 이 온실 것인지 (id가 없으면 이름으로 비교) */
function belongsTo(plan: PlanSummary, house: House | undefined) {
  if (!house) return false;
  if (plan.greenhouseId != null) return plan.greenhouseId === house.greenhouseId;
  return Boolean(plan.greenhouseName && plan.greenhouseName.trim() === house.greenhouseName.trim());
}

/** 온실 환경변화 목록: 최근 측정값 + 그래프/표로 보는 측정 이력 */
export function EnvironmentChangePage() {
  const notify = useToast();
  const order = useRequestOrder();

  const [houses, setHouses] = useState<House[]>([]);
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [houseId, setHouseId] = useState('');
  const [planId, setPlanId] = useState('');

  const [rangeDraft, setRangeDraft] = useState(NO_RANGE);
  const [range, setRange] = useState(NO_RANGE);
  const [history, setHistory] = useState(EMPTY_HISTORY);

  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [metric, setMetric] = useState<MeasurementKey>(MEASUREMENTS[0].key);
  const [page, setPage] = useState(1);

  const house = houses.find(item => String(item.greenhouseId) === houseId);
  const housePlans = useMemo(() => plans.filter(plan => belongsTo(plan, house)), [plans, house]);
  const plan = housePlans.find(item => String(item.planId) === planId);

  // 1) 온실·작기 목록. 작기가 있는 첫 온실과 그 첫 작기를 고른다.
  useEffect(() => {
    Promise.all([fetchGreenhouses(), fetchPlans()])
      .then(([greenhouseList, planList]) => {
        const houseList = housesFrom(greenhouseList, planList);
        const first = houseList.find(item => planList.some(p => belongsTo(p, item))) ?? houseList[0];
        setHouses(houseList);
        setPlans(planList);
        setHouseId(first ? String(first.greenhouseId) : '');
        setPlanId(String(planList.find(p => belongsTo(p, first))?.planId ?? ''));
      })
      .catch(() => notify('온실 및 작기 목록을 불러오지 못했습니다.'));
  }, [notify]);

  // 2) 선택한 작기의 최근 측정값과 기간 내 측정 이력
  const loadHistory = useCallback(
    async (targetPlanId: string, targetRange: DateRange) => {
      const ticket = order.next();
      setPage(1);
      if (!targetPlanId) {
        setHistory(EMPTY_HISTORY);
        return;
      }
      try {
        const [latest, rows] = await Promise.all([
          fetchLatestReading(targetPlanId),
          fetchReadings(targetPlanId, targetRange.from, targetRange.to),
        ]);
        if (!order.isLatest(ticket)) return;
        setHistory({ latest: latest ?? null, rows: [...(rows ?? [])].sort((a, b) => b.measuredAt.localeCompare(a.measuredAt)) });
      } catch {
        if (!order.isLatest(ticket)) return;
        notify('환경변화 이력을 불러오지 못했습니다.');
        setHistory(EMPTY_HISTORY);
      }
    },
    [notify, order],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 작기가 바뀌면 이력을 새로 불러온다.
    void loadHistory(planId, range);
  }, [planId, range, loadHistory]);

  function changeHouse(nextHouseId: string) {
    const nextHouse = houses.find(item => String(item.greenhouseId) === nextHouseId);
    setHouseId(nextHouseId);
    setPlanId(String(plans.find(item => belongsTo(item, nextHouse))?.planId ?? ''));
  }

  function search() {
    if (rangeDraft.from && rangeDraft.to && rangeDraft.from > rangeDraft.to) {
      notify('측정 시작일과 종료일을 확인하세요.');
      return;
    }
    setRange({ ...rangeDraft });
  }

  const field = MEASUREMENTS.find(item => item.key === metric) ?? MEASUREMENTS[0];
  const totalPages = Math.ceil(history.rows.length / PAGE_SIZE);
  const start = (page - 1) * PAGE_SIZE;
  const pageRows = history.rows.slice(start, start + PAGE_SIZE);

  return (
    <Page crumb="온실 / 온실 환경변화 / 목록">
      <div className="pagehead">
        <h1>온실 환경변화 목록</h1>
        <span className="counter">총 {history.rows.length}건</span>
      </div>

      <section className="panel context-bar-panel" aria-label="조회 온실 및 작기 선택">
        <div className="panel-body context-bar">
          <div className="context-bar-fields">
            <div className="context-bar-select">
              <label htmlFor="envGh">온실명</label>
              <select
                className="ctrl"
                id="envGh"
                value={houseId}
                disabled={!houses.length}
                onChange={event => changeHouse(event.target.value)}
              >
                {houses.length ? (
                  houses.map(item => (
                    <option key={item.greenhouseId} value={item.greenhouseId}>
                      {item.greenhouseName}
                    </option>
                  ))
                ) : (
                  <option value="">등록된 온실이 없습니다</option>
                )}
              </select>
            </div>
            <div className="context-bar-select">
              <label htmlFor="envCycle">작기계획명</label>
              <select
                className="ctrl"
                id="envCycle"
                value={planId}
                disabled={!housePlans.length}
                onChange={event => setPlanId(event.target.value)}
              >
                {housePlans.length ? (
                  housePlans.map(item => (
                    <option key={item.planId} value={item.planId}>
                      {item.planStatus ? `${item.planName} (${item.planStatus})` : item.planName}
                    </option>
                  ))
                ) : (
                  <option value="">등록된 작기계획이 없습니다</option>
                )}
              </select>
            </div>
          </div>
          <div className="context-bar-meta">
            {plan && <span className="bg-light-success">{plan.planStatus || '진행'}</span>}
            <span>
              {plan ? (plan.varietyName ? `${plan.cropName || '-'} (${plan.varietyName})` : plan.cropName || '-') : '작기계획 없음'}
            </span>
          </div>
        </div>
      </section>

      <LatestReadings latest={history.latest} />

      <section className="panel env-history-panel" aria-label="온실 환경변화 이력 조회">
        <div className="panel-head env-history-head">
          <div className="env-inline-tabs" role="tablist" aria-label="환경변화 보기 방식">
            <button
              type="button"
              className="env-inline-tab"
              id="envTabChart"
              role="tab"
              aria-selected={view === 'chart'}
              onClick={() => setView('chart')}
            >
              그래프로 보기
            </button>
            <button
              type="button"
              className="env-inline-tab"
              id="envTabTable"
              role="tab"
              aria-selected={view === 'table'}
              onClick={() => setView('table')}
            >
              목록으로 보기
            </button>
          </div>
          <div className="env-history-controls">
            {view === 'chart' && (
              <label className="env-ctrl-field">
                <span>항목</span>
                <select className="ctrl" value={metric} onChange={event => setMetric(event.target.value as MeasurementKey)}>
                  {MEASUREMENTS.map(item => (
                    <option key={item.key} value={item.key}>
                      {item.label} ({item.unit})
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="env-period-filter">
              <label className="env-ctrl-field" htmlFor="envTrigger">
                측정 기간
              </label>
              <DateRangePicker id="env" value={rangeDraft} onChange={setRangeDraft} />
              <button type="button" className="btn main env-search-btn" onClick={search}>
                검색
              </button>
            </div>
          </div>
        </div>

        {view === 'chart' ? (
          <ReadingChart readings={history.rows} field={field} range={range} />
        ) : (
          <div>
            <div className="tablewrap">
              <CardTable
                caption="온실 환경변화 측정 목록"
                className="module-table env-table"
                columns={readingColumns(history.rows.length - start)}
                rows={pageRows}
                rowKey={reading => reading.environmentHistoryId}
                emptyMessage={plan ? '해당 조건의 측정 기록이 없습니다.' : '조회 가능한 작기계획이 없습니다.'}
              />
            </div>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} label="환경변화 페이지 이동" />
          </div>
        )}
      </section>
    </Page>
  );
}
