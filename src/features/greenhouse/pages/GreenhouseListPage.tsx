import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { FilterForm } from '../../../shared/components/FilterForm';
import { Pagination } from '../../../shared/components/Pagination';
import { useToast } from '../../../shared/components/toast';
import { Page } from '../../../shared/layouts/Page';
import { countActive, uniqueSorted, withUnit } from '../../../shared/utils/format';
import { usePagedList } from '../../../shared/utils/usePagedList';
import { fetchGreenhousePage, fetchGreenhouses } from '../api';
import { GreenhouseImage } from '../components/GreenhouseImage';
import type { Greenhouse, GreenhouseFilters } from '../types';

const EMPTY_FILTERS: GreenhouseFilters = { greenhouseName: '', greenhouseType: '', coverType: '', mediumType: '' };

const FILTER_FIELDS: Array<{ name: keyof GreenhouseFilters; label: string }> = [
  { name: 'greenhouseName', label: '온실명' },
  { name: 'greenhouseType', label: '온실유형' },
  { name: 'coverType', label: '피복형태' },
  { name: 'mediumType', label: '배지형태' },
];

/** 온실 목록 (카드) */
export function GreenhouseListPage() {
  const notify = useToast();
  const list = usePagedList(fetchGreenhousePage, EMPTY_FILTERS);
  const [form, setForm] = useState(EMPTY_FILTERS);
  const [all, setAll] = useState<Greenhouse[]>([]);

  // 검색 선택지는 전체 온실에서 뽑는다.
  useEffect(() => {
    fetchGreenhouses()
      .then(setAll)
      .catch(() => notify('온실 검색 조건을 불러오지 못했습니다.'));
  }, [notify]);

  return (
    <Page crumb="온실 / 온실 정보 / 목록">
      {/* 제목과 목록을 한 덩어리로 묶는다 (page-content의 칸 간격이 그 사이에 생기지 않게) */}
      <div>
        <div className="pagehead">
          <div>
            <h1>온실 정보</h1>
          </div>
        </div>
        <section className="panel list-section" aria-label="온실 목록">
          <FilterForm id="ghFilters" activeCount={countActive(form)} onSubmit={() => list.search(form)}>
            {FILTER_FIELDS.map(field => (
              <label key={field.name} className="list-ctrl-field">
                <span>{field.label}</span>
                <select
                  className="ctrl"
                  value={form[field.name]}
                  onChange={event => setForm({ ...form, [field.name]: event.target.value })}
                >
                  <option value="">전체</option>
                  {uniqueSorted(all.map(house => house[field.name])).map(value => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            ))}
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
              <Link className="btn main" to="/greenhouses/new">
                + 온실 등록
              </Link>
            </div>
          </div>
          <div className="panel-body">
            <div className="gh-card-grid">
              {list.loading && <p className="empty">온실 목록을 불러오는 중입니다.</p>}
              {list.error && (
                <p className="empty" role="alert">
                  {list.error}
                </p>
              )}
              {list.data?.items.length === 0 && <p className="empty">조건에 맞는 온실이 없습니다.</p>}
              {list.data?.items.map(house => (
                <GreenhouseCard key={house.greenhouseId} house={house} />
              ))}
            </div>
          </div>
          {list.data && (
            <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={list.goTo} label="온실 목록 페이지" />
          )}
        </section>
      </div>
    </Page>
  );
}

function GreenhouseCard({ house }: { house: Greenhouse }) {
  const detail = `/greenhouses/${house.greenhouseId}`;
  const name = house.greenhouseName || '이름 없음';
  return (
    <article className="gh-card">
      <Link className="gh-card-media" to={detail} aria-label={`${name} 상세 보기`}>
        <GreenhouseImage src={house.greenhouseImageUrl} alt={`${name} 사진`} />
      </Link>
      <div className="gh-card-body">
        <div className="gh-card-head">
          <Link className="gh-card-title" to={detail}>
            {name}
          </Link>
        </div>
        <dl className="gh-card-specs">
          <div>
            <dt>피복형태</dt>
            <dd>{house.coverType || '—'}</dd>
          </div>
          <div>
            <dt>동 수</dt>
            <dd>{withUnit(house.buildingCount, '동')}</dd>
          </div>
          <div>
            <dt>등록 면적</dt>
            <dd>{withUnit(house.registeredArea, ' ㎡')}</dd>
          </div>
          <div>
            <dt>배지형태</dt>
            <dd>{house.mediumType || '—'}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
