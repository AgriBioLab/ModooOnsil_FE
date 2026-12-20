import { useState, type FormEvent } from 'react';
import { useAuth, useMember } from '../../../shared/auth/auth';
import { useToast } from '../../../shared/components/toast';
import { searchAddress } from '../../../shared/utils/daumPostcode';
import { updateFarm, type FarmProfile } from '../api';
import { Facts } from '../../../shared/components/Facts';
import { ProfileField } from './ProfileField';

const toForm = (farm: FarmProfile) => ({
  farmName: farm.farmName || '',
  mainCrop: farm.mainCrop || '',
  address: farm.address || '',
  addressDetail: farm.addressDetail || '',
  description: farm.description || '',
});

/** 내정보 > 농장정보 탭 (보기 · 수정) */
export function FarmInfoTab({ onEditingChange }: { onEditingChange: (editing: boolean) => void }) {
  const member = useMember();
  const { updateMember } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState<ReturnType<typeof toForm> | null>(null);
  const [error, setError] = useState('');
  const [addressTyping, setAddressTyping] = useState(false);
  const [saving, setSaving] = useState(false);

  function setEditing(editing: boolean) {
    setForm(editing ? toForm(member) : null);
    setError('');
    setAddressTyping(false);
    onEditingChange(editing);
  }

  async function handleAddressSearch() {
    try {
      const address = await searchAddress();
      setForm(current => current && { ...current, address });
      document.getElementById('profAddressDetail')?.focus();
    } catch {
      setAddressTyping(true);
      document.getElementById('profAddress')?.focus();
      notify('카카오 주소 API를 불러올 수 없어 직접 입력으로 전환했습니다.');
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form || saving) return;
    if (!form.farmName.trim()) {
      setError('농장명을 입력하세요.');
      document.getElementById('profFarmName')?.focus();
      return;
    }
    setSaving(true);
    try {
      const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim() || null]));
      const saved = await updateFarm(values as FarmProfile);
      updateMember({
        farmName: saved.farmName,
        address: saved.address,
        addressDetail: saved.addressDetail,
        mainCrop: saved.mainCrop,
        description: saved.description,
      });
      setEditing(false);
      notify('농장정보를 저장했습니다.');
    } catch {
      notify('프로필을 저장하지 못했습니다. 다시 시도하세요.');
    } finally {
      setSaving(false);
    }
  }

  if (!form) {
    return (
      <section className="panel">
        <div className="panel-head">
          <p className="panel-title">농장정보</p>
          <button type="button" className="btn" onClick={() => setEditing(true)}>
            수정
          </button>
        </div>
        <div className="panel-body">
          <Facts
            items={[
              ['농장명', member.farmName],
              ['주요 재배 품목', member.mainCrop],
              ['농장 주소', [member.address, member.addressDetail].filter(Boolean).join(' ')],
              ['농장 소개', member.description],
            ]}
          />
        </div>
      </section>
    );
  }

  const field = (name: keyof typeof form) => ({
    id: `prof${name === 'description' ? 'Desc' : name.charAt(0).toUpperCase() + name.slice(1)}`,
    name,
    className: name === 'description' ? 'ctrl textarea' : 'ctrl',
    value: form[name],
    onChange: (event: { target: { value: string } }) => {
      setForm({ ...form, [name]: event.target.value });
      if (name === 'farmName') setError('');
    },
  });

  return (
    <section className="panel">
      <div className="panel-head">
        <p className="panel-title">농장정보 수정</p>
      </div>
      <div className="panel-body">
        <form className="profile-form" noValidate onSubmit={handleSubmit}>
          <div className="module-input-grid profile-form-grid">
            <ProfileField id="profFarmName" label="농장명" required error={error}>
              <input
                {...field('farmName')}
                type="text"
                maxLength={100}
                required
                autoFocus
                aria-invalid={error ? true : undefined}
                aria-describedby="profFarmName-error"
              />
            </ProfileField>
            <ProfileField id="profMainCrop" label="주요 재배 품목">
              <input {...field('mainCrop')} maxLength={100} />
            </ProfileField>
            <ProfileField id="profAddress" label="농장 주소">
              <div className="profile-address">
                <input {...field('address')} maxLength={255} readOnly={!addressTyping} />
                <button type="button" className="btn" onClick={handleAddressSearch}>
                  주소 검색
                </button>
              </div>
            </ProfileField>
            <ProfileField id="profAddressDetail" label="상세 주소">
              <input {...field('addressDetail')} maxLength={255} />
            </ProfileField>
            <ProfileField id="profDesc" label="농장 소개" className="field profile-description">
              <textarea {...field('description')} />
            </ProfileField>
          </div>
          <div className="module-actions profile-form-actions">
            <button type="button" className="btn" onClick={() => setEditing(false)}>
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
