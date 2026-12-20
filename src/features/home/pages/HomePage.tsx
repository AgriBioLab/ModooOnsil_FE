import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMember } from '../../../shared/auth/auth';
import { Badge } from '../../../shared/components/Krds';
import { Page } from '../../../shared/layouts/Page';
import { dateOnly, dateTime } from '../../../shared/utils/date';
import { fetchDiaries } from '../../cultivation/diary/api';
import type { DiarySummary } from '../../cultivation/diary/types';
import { fetchPlans } from '../../cultivation/plan/api';
import type { PlanSummary } from '../../cultivation/plan/types';
import { fetchIssues } from '../../environment/api';
import { issueTone, type EnvironmentIssue } from '../../environment/types';
import { fetchGreenhouses } from '../../greenhouse/api';
import type { Greenhouse } from '../../greenhouse/types';

interface Dashboard {
  greenhouses?: Greenhouse[];
  plans?: PlanSummary[];
  diaries?: DiarySummary[];
  issues?: EnvironmentIssue[];
}

/** 한 API가 실패해도 나머지는 보여 준다. */
async function loadDashboard(): Promise<Dashboard> {
  const [greenhouses, plans, diaries, issues] = await Promise.allSettled([fetchGreenhouses(), fetchPlans(), fetchDiaries(), fetchIssues()]);
  const value = <T,>(result: PromiseSettledResult<T>) => (result.status === 'fulfilled' ? result.value : undefined);
  return { greenhouses: value(greenhouses), plans: value(plans), diaries: value(diaries), issues: value(issues) };
}

/** 홈: 최근 재배일지 · 주요 현황 · 환경 이슈 */
export function HomePage() {
  const member = useMember();
  const navigate = useNavigate();
  const [data, setData] = useState<Dashboard>({});

  useEffect(() => {
    loadDashboard().then(setData);
  }, []);

  const diaries = [...(data.diaries ?? [])].sort((a, b) => b.workedAt.localeCompare(a.workedAt));
  const issues = data.issues ?? [];
  const unresolved = issues.filter(issue => issue.issueStatus !== '조치 완료');
  const issuePreview = (unresolved.length ? unresolved : issues).slice(0, 5);
  const incompleteTasks = diaries.reduce((sum, diary) => sum + Number(diary.incompleteTaskCount || 0), 0);
  const runningPlans = (data.plans ?? []).filter(plan => plan.planStatus === '진행').length;

  const kpis = [
    { label: '미해결 환경 이슈', value: `${unresolved.length}건`, to: '/greenhouses/environment-issues' },
    { label: '미완료 작업', value: `${incompleteTasks}건`, to: '/cultivation-diaries' },
    { label: '진행 중 작기', value: `${runningPlans}건`, to: '/cultivation-plans' },
    { label: '운영 온실', value: `${data.greenhouses?.length ?? 0}개소`, to: '/greenhouses' },
  ];

  return (
    <Page crumb="홈 / 농장 현황">
      <div className="pagehead">
        <div>
          <h1>{member.farmName ? `${member.farmName} 현황` : '모두의온실 현황'}</h1>
        </div>
      </div>
      <div className="home-scroll">
        <section className="panel home-recent-diaries" aria-label="최근 재배일지">
          <div className="panel-head">
            <p className="panel-title">최근 재배일지</p>
            <Link className="btn main diary-list-create" to="/cultivation-diaries/new">
              + 일지 등록
            </Link>
          </div>
          <div className="home-feed-list">
            {diaries.length === 0 && <p className="empty home-empty-feed">등록된 재배일지가 없습니다.</p>}
            {diaries.slice(0, 3).map(diary => {
              const incomplete = Number(diary.incompleteTaskCount || 0);
              return (
                <button
                  key={diary.diaryId}
                  type="button"
                  className="home-feed-item"
                  onClick={() => navigate(`/cultivation-diaries/${diary.diaryId}`)}
                >
                  <div className="home-feed-main">
                    <span className="home-feed-title">
                      {dateOnly(diary.workedAt) || '—'} · {diary.planName || '작기계획'}
                    </span>
                    <span className="home-feed-sub">
                      {diary.greenhouseName || '—'} · {diary.cropName || '—'} · {diary.growthStage || '-'}
                    </span>
                  </div>
                  <div className="home-feed-right">
                    <Badge tone={incomplete > 0 ? 'warning' : 'success'}>{incomplete > 0 ? `미완료 ${incomplete}` : '완료'}</Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="home-kpis" aria-label="농장 주요 현황">
          {kpis.map(kpi => (
            <button key={kpi.label} type="button" className="home-kpi-card" onClick={() => navigate(kpi.to)}>
              <span className="home-kpi-label">{kpi.label}</span>
              <span className="home-kpi-value">{kpi.value}</span>
            </button>
          ))}
        </section>

        <section className="panel" aria-label="온실 환경 이슈">
          <div className="panel-head">
            <p className="panel-title">온실 환경 이슈</p>
            <Link className="btn xs" to="/greenhouses/environment-issues">
              전체 보기
            </Link>
          </div>
          <div className="home-feed-list">
            {issuePreview.length === 0 && <p className="empty home-empty-feed">현재 조치가 필요한 환경 이슈가 없습니다.</p>}
            {issuePreview.map(issue => (
              <button
                key={issue.issueId}
                type="button"
                className="home-feed-item"
                onClick={() => navigate(`/greenhouses/environment-issues?issueId=${issue.issueId}`)}
              >
                <div className="home-feed-main">
                  <span className="home-feed-title">
                    {issue.issueType || '환경'} · {issue.issueMessage || '이상 감지'}
                  </span>
                  <span className="home-feed-sub">
                    {dateTime(issue.occurredAt)} · {issue.greenhouseName || '—'} · {issue.planName || '작기계획'}
                  </span>
                </div>
                <div className="home-feed-right">
                  <Badge tone={issueTone(issue.issueStatus)}>{issue.issueStatus || '발생'}</Badge>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}
