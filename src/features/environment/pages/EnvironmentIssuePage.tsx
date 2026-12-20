import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { CardTable, type Column } from '../../../shared/components/CardTable';
import { FilterForm } from '../../../shared/components/FilterForm';
import { Badge } from '../../../shared/components/Krds';
import { Pagination } from '../../../shared/components/Pagination';
import { useToast } from '../../../shared/components/toast';
import { Page } from '../../../shared/layouts/Page';
import { dateTime } from '../../../shared/utils/date';
import { usePagedList } from '../../../shared/utils/usePagedList';
import { fetchPlans } from '../../cultivation/plan/api';
import type { PlanSummary } from '../../cultivation/plan/types';
import { fetchIssue, fetchIssuePage, saveIssueAction } from '../api';
import { ISSUE_STATUSES, issueTone, type EnvironmentIssue, type IssueFilters, type IssueStatus } from '../types';

const EMPTY_FILTERS: IssueFilters = { planId: '', issueStatus: 'all' };

/** 측정값: 소수 둘째 자리까지, 정수면 소수점 없이 */
function issueValue(value: number | null) {
  if (value === null || value === undefined) return '—';
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(2).replace(/\.00$/, '') : String(value);
}

/** 온실 환경 이슈 목록 + 조치 상태·내용 관리 */
export function EnvironmentIssuePage() {
  const notify = useToast();
  const [params] = useSearchParams();
  const list = usePagedList(fetchIssuePage, EMPTY_FILTERS);
  const [form, setForm] = useState(EMPTY_FILTERS);
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [active, setActive] = useState<EnvironmentIssue | null>(null);

  useEffect(() => {
    fetchPlans()
      .then(setPlans)
      .catch(() => undefined); // 실패해도 '전체 작기계획'으로 검색할 수 있다.
  }, []);

  // 주소에 ?issueId=가 있으면(홈 화면 이슈 목록에서 진입) 그 이슈의 조치 패널을 연다.
  const requestedId = Number(params.get('issueId'));
  const openedRequest = useRef(false);
  useEffect(() => {
    if (!requestedId || openedRequest.current || !list.data) return;
    openedRequest.current = true;
    const inPage = list.data.items.find(issue => issue.issueId === requestedId);
    Promise.resolve(inPage ?? fetchIssue(requestedId))
      .then(setActive)
      .catch(() => undefined);
  }, [requestedId, list.data]);

  function search(filters: IssueFilters) {
    setActive(null);
    list.search(filters);
  }

  const columns: Column<EnvironmentIssue>[] = [
    { header: '발생 일시', className: 'col-date', cell: issue => dateTime(issue.occurredAt) },
    { header: '온실 · 작기', cell: issue => `${issue.greenhouseName || '—'} · ${issue.planName || '—'}` },
    { header: '이슈 유형', className: 'col-type', cell: issue => issue.issueType || '—' },
    { header: '측정값', className: 'tnum col-val', cell: issue => issueValue(issue.issueValue) },
    { header: '이슈 내용', cell: issue => issue.issueMessage || '—' },
    {
      header: '상태',
      className: 'col-status',
      cell: issue => <Badge tone={issueTone(issue.issueStatus)}>{issue.issueStatus || '발생'}</Badge>,
    },
    {
      header: '조치',
      className: 'col-status',
      cell: issue => (
        <button type="button" className="btn xs" onClick={() => setActive(issue)}>
          조치
        </button>
      ),
    },
  ];

  return (
    <Page crumb="온실 / 온실 환경 이슈 / 목록">
      {/* 제목과 목록을 한 덩어리로 묶는다 (page-content의 칸 간격이 그 사이에 생기지 않게) */}
      <div>
        <div className="pagehead">
          <div>
            <h1>온실 환경 이슈</h1>
          </div>
        </div>

        <section className="panel list-section" aria-label="온실 환경 이슈 목록">
          <FilterForm
            id="issueFilters"
            activeCount={(form.planId ? 1 : 0) + (form.issueStatus === 'all' ? 0 : 1)}
            onSubmit={() => search(form)}
          >
            <label className="list-ctrl-field">
              <span>작기계획</span>
              <select className="ctrl" value={form.planId} onChange={event => setForm({ ...form, planId: event.target.value })}>
                <option value="">전체 작기계획</option>
                {plans.map(plan => (
                  <option key={plan.planId} value={plan.planId}>
                    {plan.planName}
                  </option>
                ))}
              </select>
            </label>
            <label className="list-ctrl-field">
              <span>조치 상태</span>
              <select className="ctrl" value={form.issueStatus} onChange={event => setForm({ ...form, issueStatus: event.target.value })}>
                <option value="all">전체 상태</option>
                {ISSUE_STATUSES.map(status => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <div className="list-filter-actions">
              <button
                type="button"
                className="btn list-reset-btn"
                onClick={() => {
                  setForm(EMPTY_FILTERS);
                  search(EMPTY_FILTERS);
                }}
              >
                초기화
              </button>
              <button type="submit" className="btn main list-search-btn">
                검색
              </button>
            </div>
          </FilterForm>

          <div className="list-summary-bar">
            <span className="list-total-count" aria-live="polite">
              총 <span className="list-count-value">{list.data?.total ?? 0}</span>건
            </span>
          </div>

          <div className="tablewrap">
            <CardTable
              caption="온실 환경 이슈 목록"
              className="issue-table"
              columns={columns}
              rows={list.data?.items ?? []}
              rowKey={issue => issue.issueId}
              emptyMessage={list.loading ? '이슈 목록을 불러오는 중입니다.' : list.error || '조회된 환경 이슈가 없습니다.'}
              emptyIsError={Boolean(list.error)}
            />
          </div>
          {list.data && (
            <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={list.goTo} label="온실 환경 이슈 목록 페이지" />
          )}
        </section>

        {active && (
          <IssueActionPanel
            key={active.issueId}
            issue={active}
            onClose={() => setActive(null)}
            onSaved={() => {
              notify('환경 이슈 조치 내역을 저장했습니다.');
              setActive(null);
              list.reload();
            }}
          />
        )}
      </div>
    </Page>
  );
}

interface ActionPanelProps {
  issue: EnvironmentIssue;
  onClose: () => void;
  onSaved: () => void;
}

/** 선택한 이슈의 조치 상태·내용 입력 패널 */
function IssueActionPanel({ issue, onClose, onSaved }: ActionPanelProps) {
  const notify = useToast();
  const [status, setStatus] = useState<IssueStatus>(issue.issueStatus || '발생');
  const [content, setContent] = useState(issue.actionContent || '');
  const [saving, setSaving] = useState(false);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await saveIssueAction(issue.issueId, status, content);
      onSaved();
    } catch (failure) {
      notify((failure as Error).message);
      setSaving(false);
    }
  }

  return (
    <section ref={panel} className="panel env-issue-action-panel" aria-label="환경 이슈 조치 관리">
      <div className="panel-head">
        <p className="panel-title">환경 이슈 조치 관리</p>
        <button type="button" className="btn xs" onClick={onClose}>
          닫기
        </button>
      </div>
      <div className="panel-body">
        <div className="issue-action-summary">
          <div>
            <strong>{issue.issueType || '환경'}</strong> · {issue.issueMessage || '—'}
          </div>
          <div>
            {dateTime(issue.occurredAt)} · {issue.greenhouseName || '—'} ({issue.planName || '작기계획'})
          </div>
        </div>
        <form className="issue-action-form" onSubmit={save}>
          <div className="field">
            <label htmlFor="issueNextStatus">조치 상태</label>
            <select
              className="ctrl"
              id="issueNextStatus"
              required
              value={status}
              onChange={event => setStatus(event.target.value as IssueStatus)}
            >
              {ISSUE_STATUSES.map(option => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="issueActionContent">조치 내용</label>
            <textarea
              className="ctrl"
              id="issueActionContent"
              rows={3}
              placeholder="조치 내역 또는 점검 메모를 입력하세요."
              value={content}
              onChange={event => setContent(event.target.value)}
            />
          </div>
          <div className="issue-action-buttons">
            <button type="button" className="btn" onClick={onClose}>
              취소
            </button>
            <button type="submit" className="btn main" disabled={saving}>
              저장
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
