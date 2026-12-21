import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Facts } from '../../../../shared/components/Facts';
import { useConfirm } from '../../../../shared/components/confirm';
import { useToast } from '../../../../shared/components/toast';
import { Page } from '../../../../shared/layouts/Page';
import { period } from '../../../../shared/utils/date';
import { cropLabel } from '../../../crop-standard/types';
import { deletePlan, endPlan, fetchPlan, startPlan } from '../api';
import { PlanStatusBadge } from '../components/PlanStatusBadge';
import type { Plan } from '../types';

/** 작기계획 상세. 미진행이면 수정·시작·삭제, 진행 중이면 종료할 수 있다. */
export function PlanDetailPage() {
  const { planId = '' } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const confirm = useConfirm();
  const [plan, setPlan] = useState<Plan>();
  const [error, setError] = useState('');
  const [endReason, setEndReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchPlan(planId)
      .then(setPlan)
      .catch((failure: Error) => setError(failure.message));
  }, [planId]);

  /** 시작·종료·삭제 공통 처리: 버튼을 잠그고, 실패하면 오류를 보여 준다. */
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleStart() {
    if (!plan || !(await confirm({ title: '작기 시작', message: `‘${plan.planName}’ 작기를 시작할까요?`, action: '시작', danger: false })))
      return;
    await run(async () => {
      setPlan(await startPlan(planId));
      notify('작기를 시작했습니다.');
    });
  }

  async function handleDelete() {
    if (!plan || !(await confirm({ title: '작기 삭제', message: `‘${plan.planName}’ 작기를 삭제할까요?`, action: '삭제' }))) return;
    await run(async () => {
      await deletePlan(planId);
      navigate('/cultivation-plans');
      notify('작기를 삭제했습니다.');
    });
  }

  async function handleEnd(event: FormEvent) {
    event.preventDefault();
    if (!plan) return;
    if (!endReason.trim()) {
      setError('종료 사유를 입력해 주세요.');
      return;
    }
    if (!(await confirm({ title: '작기 종료', message: `‘${plan.planName}’ 작기를 종료할까요?`, action: '종료', danger: false }))) return;
    await run(async () => {
      setPlan(await endPlan(planId, endReason.trim()));
      setEndReason('');
      notify('작기를 종료했습니다.');
    });
  }

  const pending = plan?.planStatus === '미진행';

  return (
    <Page crumb={<Link to="/cultivation-plans">작기계획</Link>}>
      {error && (
        <p className="errorbox" role="alert">
          {error}
        </p>
      )}
      <section>
        <div className="pagehead">
          <h1>작기계획 상세</h1>
        </div>
        <section className="panel" aria-label="작기계획 상세 정보">
          <div className="panel-head">
            <div className="panel-head-title">
              <p className="panel-title">{plan?.planName || '—'}</p>
              <PlanStatusBadge status={plan?.planStatus} />
            </div>
          </div>
          <div className="panel-body">
            {plan && (
              <Facts
                className="profile-facts plan-detail-facts"
                items={[
                  ['작기계획명', plan.planName],
                  ['온실', plan.greenhouseName],
                  ['품목 · 품종', cropLabel(plan)],
                  ['계획 기간', period(plan.plannedStartDate, plan.plannedEndDate)],
                  ['실제 기간', period(plan.actualStartDate, plan.actualEndDate)],
                  ['상태', plan.planStatus],
                  ['종료 사유', plan.endReason],
                ]}
              />
            )}
            {pending && (
              <div className="plan-start-action">
                <button type="button" className="btn main" disabled={busy} onClick={handleStart}>
                  작기 시작
                </button>
              </div>
            )}
            {plan?.planStatus === '진행' && (
              <form className="plan-end-form" noValidate onSubmit={handleEnd}>
                <label htmlFor="endReason">종료 사유</label>
                <div className="plan-end-actions">
                  <textarea
                    className="ctrl"
                    id="endReason"
                    rows={1}
                    required
                    maxLength={1000}
                    value={endReason}
                    onChange={event => setEndReason(event.target.value)}
                  />
                  <button type="submit" className="btn main" disabled={busy}>
                    종료
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
        <div className="module-actions detail-action-bar">
          <Link className="btn" to="/cultivation-plans">
            목록
          </Link>
          {pending && (
            <>
              <button type="button" className="btn danger" disabled={busy} onClick={handleDelete}>
                삭제
              </button>
              <Link className="btn main" to={`/cultivation-plans/${planId}/edit`}>
                수정
              </Link>
            </>
          )}
        </div>
      </section>
    </Page>
  );
}
