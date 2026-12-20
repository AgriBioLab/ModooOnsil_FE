import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Page } from '../../../../shared/layouts/Page';
import { dateOnly } from '../../../../shared/utils/date';
import { useRequestOrder } from '../../../../shared/utils/useRequestOrder';
import { fetchCropStandards, fetchCrops } from '../../../crop-standard/api';
import { cropLabel, type Crop } from '../../../crop-standard/types';
import { fetchGreenhouses } from '../../../greenhouse/api';
import type { Greenhouse } from '../../../greenhouse/types';
import { fetchPlan, savePlan } from '../api';
import type { Plan } from '../types';

const EMPTY_FORM = { planName: '', greenhouseId: '', cropId: '', plannedStartDate: '', plannedEndDate: '' };

/** 날짜만 바꿨으면 기존 시각을 그대로 두고, 아니면 00:00:00을 붙인다. */
const withTime = (date: string, previous?: string) => (previous?.startsWith(`${date}T`) ? previous : `${date}T00:00:00`);

/**
 * 작기계획 등록(/cultivation-plans/new) · 수정(/cultivation-plans/:id/edit).
 * 품목을 고르면 그 품목의 첫 생육단계 기준(standardId)으로 저장한다.
 */
export function PlanFormPage() {
  const { planId } = useParams();
  const isEdit = Boolean(planId);
  const navigate = useNavigate();
  const standardsOrder = useRequestOrder();
  const [options, setOptions] = useState<{ greenhouses: Greenhouse[]; crops: Crop[] }>();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [standardId, setStandardId] = useState<number>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([fetchGreenhouses(), fetchCrops(), planId ? fetchPlan(planId) : null])
      .then(([greenhouses, crops, existing]) => {
        if (existing && existing.planStatus !== '미진행') throw new Error('미진행 상태의 작기만 수정할 수 있습니다.');
        setOptions({ greenhouses, crops });
        if (existing) {
          setPlan(existing);
          setForm({
            planName: existing.planName,
            greenhouseId: String(existing.greenhouseId),
            cropId: String(existing.cropId),
            plannedStartDate: dateOnly(existing.plannedStartDate),
            plannedEndDate: dateOnly(existing.plannedEndDate),
          });
        }
      })
      .catch((failure: Error) => setError(failure.message));
  }, [planId]);

  // 품목이 바뀌면 생육단계 기준을 다시 찾는다. 수정 중이고 품목이 같으면 기존 기준을 쓴다.
  useEffect(() => {
    const ticket = standardsOrder.next();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 새 기준을 찾기 전까지 저장 버튼을 막는다.
    setStandardId(undefined);
    if (!form.cropId) return;
    fetchCropStandards(form.cropId)
      .then(standards => {
        if (!standardsOrder.isLatest(ticket)) return;
        const id = plan && String(plan.cropId) === form.cropId ? plan.standardId : standards[0]?.standardId;
        setStandardId(id);
        setError(id ? '' : '선택한 품목에 등록된 생육 단계 기준이 없습니다.');
      })
      .catch((failure: Error) => standardsOrder.isLatest(ticket) && setError(failure.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.cropId, plan]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!standardId) return;
    if (!form.planName.trim()) {
      setError('작기계획명을 입력해 주세요.');
      return;
    }
    if (form.plannedStartDate >= form.plannedEndDate) {
      setError('예정 종료는 예정 시작보다 늦어야 합니다.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const saved = await savePlan(
        {
          planName: form.planName.trim(),
          greenhouseId: Number(form.greenhouseId),
          standardId,
          plannedStartDate: withTime(form.plannedStartDate, plan?.plannedStartDate),
          plannedEndDate: withTime(form.plannedEndDate, plan?.plannedEndDate),
        },
        planId,
      );
      navigate(`/cultivation-plans/${saved.planId}`);
    } catch (failure) {
      setError((failure as Error).message);
      setSaving(false);
    }
  }

  const field = (name: keyof typeof EMPTY_FORM) => ({
    className: 'ctrl',
    name,
    required: true,
    value: form[name],
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }),
  });

  const required = (
    <span className="required" aria-hidden="true">
      *
    </span>
  );

  return (
    <Page crumb={<Link to="/cultivation-plans">작기계획</Link>}>
      {error && (
        <p className="errorbox" role="alert">
          {error}
        </p>
      )}
      <section>
        <div className="pagehead">
          <h1>{isEdit ? '작기계획 수정' : '작기계획 등록'}</h1>
        </div>
        <form id="planForm" className="panel" onSubmit={handleSubmit}>
          <fieldset id="planFields" disabled={!options || saving}>
            <div className="list-filter-strip">
              <label className="list-ctrl-field">
                <span>작기계획명 {required}</span>
                <input {...field('planName')} maxLength={100} />
              </label>
              <label className="list-ctrl-field">
                <span>온실 {required}</span>
                <select {...field('greenhouseId')}>
                  <option value="">온실 선택</option>
                  {options?.greenhouses.map(house => (
                    <option key={house.greenhouseId} value={house.greenhouseId}>
                      {house.greenhouseName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="list-ctrl-field">
                <span>품목 · 품종 {required}</span>
                <select {...field('cropId')}>
                  <option value="">품목 · 품종 선택</option>
                  {options?.crops.map(crop => (
                    <option key={crop.cropId} value={crop.cropId}>
                      {cropLabel(crop)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="list-ctrl-field">
                <span>예정 시작 {required}</span>
                <input {...field('plannedStartDate')} type="date" />
              </label>
              <label className="list-ctrl-field">
                <span>예정 종료 {required}</span>
                <input {...field('plannedEndDate')} type="date" />
              </label>
            </div>
          </fieldset>
          <div className="form-actions">
            <Link className="btn" to={isEdit ? `/cultivation-plans/${planId}` : '/cultivation-plans'}>
              취소
            </Link>
            <button type="submit" className="btn main" disabled={!standardId || saving}>
              저장
            </button>
          </div>
        </form>
      </section>
    </Page>
  );
}
