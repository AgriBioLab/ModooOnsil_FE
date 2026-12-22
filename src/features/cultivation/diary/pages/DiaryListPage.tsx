import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { SingleDatePicker } from '../../../../shared/components/DatePicker';
import { FilterForm } from '../../../../shared/components/FilterForm';
import { Pagination } from '../../../../shared/components/Pagination';
import { useToast } from '../../../../shared/components/toast';
import { Page } from '../../../../shared/layouts/Page';
import { countActive, uniqueSorted } from '../../../../shared/utils/format';
import { usePagedList } from '../../../../shared/utils/usePagedList';
import { fetchCrops } from '../../../crop-standard/api';
import type { Crop } from '../../../crop-standard/types';
import { fetchGreenhouses } from '../../../greenhouse/api';
import { fetchPlans } from '../../plan/api';
import { fetchDiaryPage } from '../api';
import { DiaryCalendar } from '../components/DiaryCalendar';
import { DiaryCard } from '../components/DiaryCard';
import type { DiaryFilters } from '../types';

const FILTER_KEYS: Array<keyof DiaryFilters> = ['planName', 'greenhouseName', 'cropName', 'varietyName', 'workedDate'];

/** 주소의 ?planName=... 값으로 처음 검색 조건을 정한다. */
const filtersFrom = (params: URLSearchParams) =>
  Object.fromEntries(FILTER_KEYS.map(key => [key, params.get(key) ?? ''])) as unknown as DiaryFilters;

interface Options {
  plans: string[];
  greenhouses: string[];
  crops: Crop[];
}

/** 재배일지 목록 (표 · 달력 보기) */
export function DiaryListPage() {
  const notify = useToast();
  const [params] = useSearchParams();
  const [initialFilters] = useState(() => filtersFrom(params));
  const list = usePagedList(fetchDiaryPage, initialFilters);
  const [form, setForm] = useState(initialFilters);
  const [options, setOptions] = useState<Options>();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [calendarTotal, setCalendarTotal] = useState(0);

  useEffect(() => {
    Promise.allSettled([fetchPlans(), fetchGreenhouses(), fetchCrops()]).then(([plans, greenhouses, crops]) => {
      setOptions({
        plans: plans.status === 'fulfilled' ? uniqueSorted(plans.value.map(plan => plan.planName)) : [],
        greenhouses: greenhouses.status === 'fulfilled' ? uniqueSorted(greenhouses.value.map(house => house.greenhouseName)) : [],
        crops: crops.status === 'fulfilled' ? crops.value : [],
      });
      if ([plans, greenhouses, crops].some(result => result.status === 'rejected')) {
        notify('일부 검색 선택지를 불러오지 못했습니다. 새로고침해서 다시 시도하세요.');
      }
    });
  }, [notify]);

  const varieties = uniqueSorted(
    (options?.crops ?? []).filter(crop => !form.cropName || crop.cropName === form.cropName).map(crop => crop.varietyName),
  );

  const select = (name: keyof DiaryFilters, label: string, allLabel: string, choices: string[]) => (
    <label className="list-ctrl-field">
      <span>{label}</span>
      <select
        className="ctrl"
        disabled={!options}
        value={form[name]}
        onChange={event => {
          const value = event.target.value;
          // 품목을 바꾸면 그 품목에 없는 품종 선택은 지운다.
          const keepVariety =
            name !== 'cropName' || (options?.crops ?? []).some(crop => crop.cropName === value && crop.varietyName === form.varietyName);
          setForm({ ...form, [name]: value, ...(keepVariety ? {} : { varietyName: '' }) });
        }}
      >
        <option value="">{allLabel}</option>
        {choices.map(choice => (
          <option key={choice} value={choice}>
            {choice}
          </option>
        ))}
      </select>
    </label>
  );

  const emptyFilters = Object.fromEntries(FILTER_KEYS.map(key => [key, ''])) as unknown as DiaryFilters;

  return (
    <Page crumb="재배일지작업 / 목록">
      <div id="diaryList">
        <div className="pagehead">
          <div>
            <h1>재배일지작업 목록</h1>
          </div>
          <Link className="btn main diary-list-create" to="/cultivation-diaries/new">
            + 일지 등록
          </Link>
        </div>
        <section className="panel list-section" aria-label="재배일지작업 목록">
          <FilterForm id="diaryFilters" activeCount={countActive(form)} onSubmit={() => list.search(form)}>
            {select('planName', '작기계획명', '전체 작기', options?.plans ?? [])}
            {select('greenhouseName', '온실명', '전체 온실', options?.greenhouses ?? [])}
            {select('cropName', '품목명', '전체 품목', uniqueSorted((options?.crops ?? []).map(crop => crop.cropName)))}
            {select('varietyName', '품종명', '전체 품종', varieties)}
            <label className="list-ctrl-field" htmlFor="workDateFilterTrigger">
              <span>실제 작업일</span>
              <SingleDatePicker id="workDateFilter" value={form.workedDate} onChange={workedDate => setForm({ ...form, workedDate })} />
            </label>
            <div className="list-filter-actions">
              <button
                className="btn list-reset-btn"
                type="button"
                onClick={() => {
                  setForm(emptyFilters);
                  list.search(emptyFilters);
                }}
              >
                초기화
              </button>
              <button className="btn main list-search-btn" type="submit">
                검색
              </button>
            </div>
          </FilterForm>
          <div className="list-summary-bar">
            <span className="list-total-count" aria-live="polite">
              총 <span className="list-count-value">{view === 'calendar' ? calendarTotal : (list.data?.total ?? 0)}</span>건
            </span>
            <div className="list-summary-actions">
              <div className="diary-view-switch" role="group" aria-label="보기 전환">
                <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
                  목록
                </button>
                <button type="button" aria-pressed={view === 'calendar'} onClick={() => setView('calendar')}>
                  달력
                </button>
              </div>
            </div>
          </div>
          {view === 'list' ? (
            <>
              <div className="diary-card-list">
                {list.loading && <p className="empty">목록을 불러오는 중입니다.</p>}
                {!list.loading && list.error && <p className="empty" role="alert">{list.error}</p>}
                {!list.loading && !list.error && !list.data?.items.length && <p className="empty">조회 결과가 없습니다.</p>}
                {list.data?.items.map(diary => <DiaryCard key={diary.diaryId} diary={diary} />)}
              </div>
              {list.data && (
                <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={list.goTo} label="재배일지 목록 페이지" />
              )}
            </>
          ) : (
            <DiaryCalendar filters={list.filters} onTotalChange={setCalendarTotal} />
          )}
        </section>
      </div>
    </Page>
  );
}
