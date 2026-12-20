import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useToast } from '../../../shared/components/toast';
import { Page } from '../../../shared/layouts/Page';
import { fetchGreenhouse, saveGreenhouse } from '../api';
import { GreenhousePhotoPicker } from '../components/GreenhousePhotoPicker';
import { NEW_GREENHOUSE, calculateArea, toForm, toInput, type GreenhouseForm } from '../form';

const SELECTS: Array<{ name: keyof GreenhouseForm; id: string; label: string; options: string[] }> = [
  { name: 'greenhouseType', id: 'ghType', label: '유형', options: ['단동', '연동'] },
  { name: 'coverType', id: 'ghCover', label: '피복형태', options: ['유리', '비닐'] },
];

/** 온실 등록(/greenhouses/new) · 수정(/greenhouses/:id/edit) */
export function GreenhouseFormPage() {
  const { greenhouseId } = useParams();
  const isEdit = Boolean(greenhouseId);
  const navigate = useNavigate();
  const notify = useToast();
  const [form, setForm] = useState(NEW_GREENHOUSE);
  /** 면적을 직접 고쳤으면 더 이상 자동 계산하지 않는다. */
  const [areaEdited, setAreaEdited] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!greenhouseId) return;
    fetchGreenhouse(greenhouseId)
      .then(house => {
        setForm(toForm(house));
        setAreaEdited(house.registeredArea !== null);
      })
      .catch((failure: Error) => setError(failure.message));
  }, [greenhouseId]);

  /** 폭·길이·동 수가 바뀌면 면적을 다시 계산한다. */
  function update(name: keyof GreenhouseForm, value: string) {
    const next = { ...form, [name]: value };
    if (name === 'registeredArea') setAreaEdited(value !== '');
    else if (!areaEdited && ['width', 'length', 'buildingCount'].includes(name)) next.registeredArea = calculateArea(next);
    setForm(next);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pendingPhoto) {
      setError('선택한 사진은 미리보기 상태입니다. 온실 정보만 저장하려면 사진 선택을 취소해 주세요.');
      return;
    }
    const result = toInput(form);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    setError('');
    setSaving(true);
    try {
      const saved = await saveGreenhouse(result.input, greenhouseId);
      navigate(`/greenhouses/${saved?.greenhouseId ?? greenhouseId ?? ''}`);
      notify(isEdit ? '온실 정보를 수정했습니다.' : '온실을 등록했습니다.');
    } catch (failure) {
      setSaving(false);
      setError((failure as Error).message);
    }
  }

  const input = (name: keyof GreenhouseForm, id: string) => ({
    id,
    className: 'ctrl',
    value: form[name],
    onChange: (event: { target: { value: string } }) => update(name, event.target.value),
  });

  return (
    <Page crumb={`온실 / 온실 정보 / ${isEdit ? '수정' : '등록'}`}>
      <div className="pagehead">
        <div>
          <h1>{isEdit ? '온실 정보 수정' : '온실 정보 등록'}</h1>
        </div>
      </div>
      <form className="module-form panel" id="ghForm" noValidate onSubmit={handleSubmit}>
        <div className="panel-head">
          <p className="panel-title">온실 정보</p>
          <span className="counter">* 필수 입력</span>
        </div>
        <div className="module-form-scroll">
          <div className="module-input-grid">
            <div className="field wide">
              <label htmlFor="ghName">
                온실명 <span className="required">*</span>
              </label>
              <input {...input('greenhouseName', 'ghName')} maxLength={100} placeholder="예: E온실" required />
            </div>
            {SELECTS.map(select => (
              <div key={select.name} className="field">
                <label htmlFor={select.id}>{select.label}</label>
                <select {...input(select.name, select.id)}>
                  <option value="">미선택</option>
                  {select.options.map(option => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <div className="field">
              <label htmlFor="ghCount">동 수</label>
              <input {...input('buildingCount', 'ghCount')} type="number" inputMode="numeric" min={1} />
            </div>
            <div className="field">
              <label htmlFor="ghMedium">배지형태</label>
              <select {...input('mediumType', 'ghMedium')}>
                <option value="">미선택</option>
                <option value="수태">수태</option>
                <option value="코코피트">코코피트</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="ghSide">측고 (m)</label>
              <input {...input('sideHeight', 'ghSide')} type="number" inputMode="decimal" step="0.01" min={0} />
            </div>
            <div className="field">
              <label htmlFor="ghWidth">폭 (m)</label>
              <input {...input('width', 'ghWidth')} type="number" inputMode="decimal" step="0.01" min={0} />
            </div>
            <div className="field">
              <label htmlFor="ghLength">길이 (m)</label>
              <input {...input('length', 'ghLength')} type="number" inputMode="decimal" step="0.01" min={0} />
            </div>
            <div className="field">
              <label htmlFor="ghArea">등록 면적 (㎡)</label>
              <input
                {...input('registeredArea', 'ghArea')}
                type="number"
                inputMode="decimal"
                step="0.01"
                min={0}
                aria-describedby="ghAreaHint"
              />
              <p className="muted small" id="ghAreaHint">
                폭 × 길이 × 동 수로 자동 계산됩니다.
              </p>
            </div>
            <GreenhousePhotoPicker savedUrl={form.greenhouseImageUrl} onPendingChange={setPendingPhoto} onError={setError} />
          </div>
          {error && (
            <div className="errorbox" role="alert">
              {error}
            </div>
          )}
        </div>
        <div className="module-actions">
          <Link className="btn" to={isEdit ? `/greenhouses/${greenhouseId}` : '/greenhouses'}>
            취소
          </Link>
          <button type="submit" className="btn main" disabled={saving}>
            {isEdit ? '수정 저장' : '등록'}
          </button>
        </div>
      </form>
    </Page>
  );
}
