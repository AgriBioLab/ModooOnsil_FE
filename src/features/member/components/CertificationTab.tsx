import { useState, type FormEvent } from 'react';
import { useAuth, useMember } from '../../../shared/auth/auth';
import { normalizeCertification } from '../../../shared/auth/certification';
import { useToast } from '../../../shared/components/toast';
import { dateOnly } from '../../../shared/utils/date';
import { isConflict, requestCertification } from '../api';
import { Facts } from '../../../shared/components/Facts';
import { ProfileField } from './ProfileField';

/** 내정보 > 농업경영체 인증 탭 */
export function CertificationTab() {
  const member = useMember();
  const { updateMember } = useAuth();
  const notify = useToast();
  const [businessNumber, setBusinessNumber] = useState(member.businessNumber || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const certification = normalizeCertification(member.certification) || '미인증';
  const certified = certification === '인증';
  const pending = certification === '인증 대기중';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!businessNumber.trim()) {
      setError('농업경영체 등록번호를 입력하세요.');
      document.getElementById('certBusinessNumber')?.focus();
      return;
    }
    setSaving(true);
    try {
      const saved = await requestCertification(businessNumber.trim());
      updateMember({ businessNumber: saved.businessNumber, certification: saved.certification });
      document.getElementById('profileCertHeading')?.focus();
      notify('농업경영체 인증을 요청했습니다. 현재 인증 대기중입니다.');
    } catch (failure) {
      notify(
        isConflict(failure)
          ? '이미 신청했거나 인증된 회원입니다. 페이지를 새로고침해 주세요.'
          : '인증 신청을 저장하지 못했습니다. 다시 시도하세요.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <p className="panel-title" id="profileCertHeading" tabIndex={-1}>
            현재 인증 상태
          </p>
        </div>
        <div className="panel-body">
          <Facts
            items={[
              ['인증 상태', certification],
              ['농업경영체 등록번호', member.businessNumber],
              ['인증일', dateOnly(member.certifiedAt)],
            ]}
          />
        </div>
      </section>
      <section className="panel">
        <div className="panel-head">
          <p className="panel-title">등록번호 인증</p>
        </div>
        <div className="panel-body">
          {certified && <p className="profile-hint">농업경영체 인증이 완료된 회원입니다.</p>}
          {pending && <p className="profile-hint">관리자가 등록번호를 확인하고 있습니다. 승인되면 인증 상태가 바뀝니다.</p>}
          {!certified && !pending && (
            <form id="certRequestForm" className="profile-form profile-form-narrow" noValidate onSubmit={handleSubmit}>
              <ProfileField id="certBusinessNumber" label="농업경영체 등록번호" required hint="예시 AGRI-2026-0001" error={error}>
                <input
                  id="certBusinessNumber"
                  name="businessNumber"
                  className="ctrl"
                  type="text"
                  maxLength={20}
                  required
                  aria-invalid={error ? true : undefined}
                  aria-describedby="certBusinessNumber-hint certBusinessNumber-error"
                  value={businessNumber}
                  onChange={event => {
                    setBusinessNumber(event.target.value);
                    setError('');
                  }}
                />
              </ProfileField>
              <div className="module-actions profile-form-actions">
                <button type="submit" className="btn main" disabled={saving}>
                  인증 요청
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
