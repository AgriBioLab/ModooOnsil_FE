import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { CardTable, type Column } from '../../../../shared/components/CardTable';
import { FilterForm } from '../../../../shared/components/FilterForm';
import { Pagination } from '../../../../shared/components/Pagination';
import { useToast } from '../../../../shared/components/toast';
import { Page } from '../../../../shared/layouts/Page';
import { period } from '../../../../shared/utils/date';
import { countActive, uniqueSorted } from '../../../../shared/utils/format';
import { usePagedList } from '../../../../shared/utils/usePagedList';
import { cropLabel } from '../../../crop-standard/types';
import { fetchPlanPage, fetchPlans } from '../api';
import { PlanStatusBadge } from '../components/PlanStatusBadge';
import type { PlanFilters, PlanSummary } from '../types';

const EMPTY_FILTERS: PlanFilters = { planName: '', planStatus: '', greenhouseName: '', cropName: '', varietyName: '' };

/** 전체 작기에서 뽑는 검색 선택지 */
const OPTION_FILTERS: Array<{ name: Exclude<keyof PlanFilters, 'planStatus'>; label: string; all: string }> = [
  { name: 'greenhouseName', label: '온실', all: '전체 온실' },
  { name: 'cropName', label: '품목', all: '전체 품목' },
  { name: 'varietyName', label: '품종', all: '전체 품종' },
];

const COLUMNS: Column<PlanSummary>[] = [
  { header: '작기계획명',
    cell: plan => (
      <div style={{ display: 'grid', justifyItems: 'start', gap: 4 }}>
        <Link to={`/cultivation-plans/${plan.planId}`}>{plan.planName}</Link>
        <PlanStatusBadge status={plan.planStatus} />
      </div>
    ),
  },
  { header: '온실', cell: plan => plan.greenhouseName || '—' },
  { header: '품목 · 품종', cell: plan => cropLabel(plan) || '—' },
  { header: '계획 기간', cell: plan => period(plan.plannedStartDate, plan.plannedEndDate) },
  { header: '실제 기간', cell: plan => period(plan.actualStartDate, plan.actualEndDate) },
];

/** 작기계획 목록 */
export function PlanListPage() {
  const notify = useToast();
  const list = usePagedList(fetchPlanPage, EMPTY_FILTERS);
  const [form, setForm] = useState(EMPTY_FILTERS);
  const [all, setAll] = useState<PlanSummary[]>([]);

  useEffect(() => {
    fetchPlans()
      .then(setAll)
      .catch((failure: Error) => notify(failure.message));
  }, [notify]);

  const select = (name: keyof PlanFilters, label: string, allLabel: string, options: string[]) => (
    <label key={name} className="list-ctrl-field">
      <span>{label}</span>
      <select className="ctrl" value={form[name]} onChange={event => setForm({ ...form, [name]: event.target.value })}>
        <option value="">{allLabel}</option>
        {options.map(option => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Page crumb="작기계획">
      {list.error && (
        <p className="errorbox" role="alert">
          {list.error}
        </p>
      )}
      {/* 제목과 목록을 한 덩어리로 묶는다 (page-content의 칸 간격이 그 사이에 생기지 않게) */}
      <div>
        <div className="pagehead">
          <div>
            <h1>작기계획 목록</h1>
          </div>
        </div>
        <section className="panel list-section" aria-label="작기계획 목록">
          <FilterForm id="planFilters" activeCount={countActive(form)} onSubmit={() => list.search(form)}>
            {select('planName', '작기계획명', '전체 작기계획', uniqueSorted(all.map(plan => plan.planName)))}
            {select('planStatus', '진행 상태', '전체 상태', ['진행', '미진행', '종료'])}
            {OPTION_FILTERS.map(filter => select(filter.name, filter.label, filter.all, uniqueSorted(all.map(plan => plan[filter.name]))))}
            <div className="list-ctrl-actions">
              <button type="submit" className="btn main">
                검색
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setForm(EMPTY_FILTERS);
                  list.search(EMPTY_FILTERS);
                }}
              >
                초기화
              </button>
            </div>
          </FilterForm>
          <div className="list-summary-bar">
            <span className="list-total-count">
              총 <span className="list-count-value">{list.data?.total ?? 0}</span>건
            </span>
            <div className="list-summary-actions">
              <Link className="btn main" to="/cultivation-plans/new">
                + 작기계획 등록
              </Link>
            </div>
          </div>
          <div className="tablewrap">
            <CardTable
              caption="작기계획 목록"
              className="module-table"
              columns={COLUMNS}
              rows={list.data?.items ?? []}
              rowKey={plan => plan.planId}
              emptyMessage={
                list.loading
                  ? '작기계획을 불러오는 중입니다.'
                  : list.error
                    ? '작기계획을 불러오지 못했습니다.'
                    : '조건에 맞는 작기계획이 없습니다.'
              }
            />
          </div>
          {list.data && (
            <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={list.goTo} label="작기계획 목록 페이지" />
          )}
        </section>
      </div>
    </Page>
  );
}
