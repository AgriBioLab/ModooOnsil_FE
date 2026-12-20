import { useState, type FormEvent } from 'react';
import { useAuth, useMember } from '../../../shared/auth/auth';
import { useToast } from '../../../shared/components/toast';
import { dateOnly } from '../../../shared/utils/date';
import { changePassword, isConflict, updateProfile } from '../api';
import { emailError } from '../signup';
import { Facts } from '../../../shared/components/Facts';
import { ProfileField } from './ProfileField';

/** 내정보 > 농민 회원정보 탭: 회원정보 보기·수정 + 비밀번호 변경 */
export function MemberInfoTab() {
  return (
    <>
      <MemberProfilePanel />
      <PasswordPanel />
    </>
  );
}

function MemberProfilePanel() {
  const member = useMember();
  const { updateMember } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState<{ displayName: string; email: string; phone: string } | null>(null);
  const [errors, setErrors] = useState({ displayName: '', email: '' });
  const [saving, setSaving] = useState(false);

  function startEditing() {
    setForm({ displayName: member.displayName || '', email: member.email || '', phone: member.phone || '' });
    setErrors({ displayName: '', email: '' });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form || saving) return;
    const nextErrors = {
      displayName: form.displayName.trim() ? '' : '대표자명을 입력하세요.',
      email: emailError(form.email),
    };
    setErrors(nextErrors);
    const firstError = nextErrors.displayName ? 'profDisplayName' : nextErrors.email ? 'profEmail' : '';
    if (firstError) {
      document.getElementById(firstError)?.focus();
      return;
    }
    setSaving(true);
    try {
      const saved = await updateProfile({
        displayName: form.displayName.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
      });
      updateMember({ displayName: saved.displayName, email: saved.email, phone: saved.phone });
      setForm(null);
      notify('농민 회원정보를 저장했습니다.');
    } catch (failure) {
      if (isConflict(failure)) {
        setErrors(current => ({ ...current, email: '이미 사용 중인 이메일입니다.' }));
        document.getElementById('profEmail')?.focus();
      } else {
        notify('프로필을 저장하지 못했습니다. 다시 시도하세요.');
      }
    } finally {
      setSaving(false);
    }
  }

  if (!form) {
    return (
      <section className="panel">
        <div className="panel-head">
          <p className="panel-title">농민 회원정보</p>
          <button type="button" className="btn" onClick={startEditing}>
            수정
          </button>
        </div>
        <div className="panel-body">
          <Facts
            items={[
              ['아이디', member.username],
              ['대표자명', member.displayName],
              ['이메일', member.email],
              ['연락처', member.phone],
              ['회원가입일', dateOnly(member.createdAt)],
            ]}
          />
        </div>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <p className="panel-title">농민 회원정보 수정</p>
      </div>
      <div className="panel-body">
        <form className="profile-form" noValidate onSubmit={handleSubmit}>
          <div className="module-input-grid profile-form-grid">
            <ProfileField id="profUsername" label="아이디">
              <input id="profUsername" className="ctrl" type="text" readOnly value={member.username} />
            </ProfileField>
            <ProfileField id="profDisplayName" label="대표자명" required error={errors.displayName}>
              <input
                id="profDisplayName"
                className="ctrl"
                type="text"
                maxLength={50}
                required
                autoFocus
                aria-invalid={errors.displayName ? true : undefined}
                aria-describedby="profDisplayName-error"
                value={form.displayName}
                onChange={event => {
                  setForm({ ...form, displayName: event.target.value });
                  setErrors({ ...errors, displayName: '' });
                }}
              />
            </ProfileField>
            <ProfileField id="profEmail" label="이메일" error={errors.email}>
              <input
                id="profEmail"
                className="ctrl"
                type="email"
                maxLength={255}
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby="profEmail-error"
                value={form.email}
                onChange={event => {
                  setForm({ ...form, email: event.target.value });
                  setErrors({ ...errors, email: '' });
                }}
              />
            </ProfileField>
            <ProfileField id="profPhone" label="연락처" error="">
              <input
                id="profPhone"
                className="ctrl"
                type="tel"
                maxLength={20}
                autoComplete="tel"
                aria-describedby="profPhone-error"
                value={form.phone}
                onChange={event => setForm({ ...form, phone: event.target.value })}
              />
            </ProfileField>
          </div>
          <div className="module-actions profile-form-actions">
            <button type="button" className="btn" onClick={() => setForm(null)}>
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

const EMPTY_PASSWORDS = { current: '', next: '', confirm: '' };

function PasswordPanel() {
  const notify = useToast();
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState(EMPTY_PASSWORDS);
  const [saving, setSaving] = useState(false);

  function validate() {
    return {
      current: values.current ? '' : '현재 비밀번호를 입력하세요.',
      next: values.next.length < 8 || values.next.length > 20 ? '새 비밀번호를 8~20자로 입력하세요.' : '',
      confirm: !values.confirm
        ? '새 비밀번호를 한 번 더 입력하세요.'
        : values.confirm === values.next
          ? ''
          : '새 비밀번호와 일치하지 않습니다.',
    };
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstError = (['current', 'next', 'confirm'] as const).find(key => nextErrors[key]);
    if (firstError) {
      document.getElementById(PASSWORD_IDS[firstError])?.focus();
      return;
    }
    setSaving(true);
    try {
      await changePassword(values.current, values.next);
      setValues(EMPTY_PASSWORDS);
      notify('비밀번호를 변경했습니다.');
    } catch (failure) {
      if (isConflict(failure)) {
        setErrors({ ...EMPTY_PASSWORDS, current: '현재 비밀번호가 일치하지 않습니다.' });
        document.getElementById('curPw')?.focus();
      } else {
        notify('비밀번호를 변경하지 못했습니다. 다시 시도하세요.');
      }
    } finally {
      setSaving(false);
    }
  }

  const input = (key: keyof typeof EMPTY_PASSWORDS, autoComplete: string, hint = false) => ({
    id: PASSWORD_IDS[key],
    className: 'ctrl',
    type: 'password',
    autoComplete,
    required: true,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': hint ? `${PASSWORD_IDS[key]}-hint ${PASSWORD_IDS[key]}-error` : `${PASSWORD_IDS[key]}-error`,
    value: values[key],
    onChange: (event: { target: { value: string } }) => {
      setValues({ ...values, [key]: event.target.value });
      setErrors({ ...errors, [key]: '' });
    },
  });

  return (
    <section className="panel">
      <div className="panel-head">
        <p className="panel-title">비밀번호 변경</p>
      </div>
      <div className="panel-body">
        <form id="passwordForm" className="profile-form profile-form-narrow" noValidate onSubmit={handleSubmit}>
          <ProfileField id="curPw" label="현재 비밀번호" required error={errors.current}>
            <input {...input('current', 'current-password')} />
          </ProfileField>
          <ProfileField id="newPw" label="새 비밀번호" required hint="8~20자로 입력하세요." error={errors.next}>
            <input {...input('next', 'new-password', true)} minLength={8} maxLength={20} />
          </ProfileField>
          <ProfileField id="chkPw" label="새 비밀번호 확인" required error={errors.confirm}>
            <input {...input('confirm', 'new-password')} minLength={8} maxLength={20} />
          </ProfileField>
          <div className="module-actions profile-form-actions">
            <button type="submit" className="btn main" disabled={saving}>
              비밀번호 변경
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

const PASSWORD_IDS = { current: 'curPw', next: 'newPw', confirm: 'chkPw' };
