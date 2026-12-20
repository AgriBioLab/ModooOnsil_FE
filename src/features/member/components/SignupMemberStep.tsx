import { useState, type FormEvent } from 'react';
import { KrdsButton, KrdsInput, KrdsTextarea } from '../../../shared/components/Krds';
import { useToast } from '../../../shared/components/toast';
import { searchAddress } from '../../../shared/utils/daumPostcode';
import { checkAvailability } from '../api';
import { describedBy, emailError, usernameError, validateDraft, type SignupDraft, type SignupField } from '../signup';
import { AuthField, type Feedback } from './AuthField';

interface Props {
  draft: SignupDraft;
  onChange: (draft: SignupDraft) => void;
  /** 다른 단계에서 돌아올 때 보여 줄 오류 (예: 가입 시 아이디 중복) */
  initialFeedback?: Partial<Record<SignupField, Feedback>>;
  /** 가입 요청. 실패하면 오류를 던진다. */
  onSubmit: () => Promise<void>;
}

const OPTIONAL_FIELDS: SignupField[] = ['email', 'phone', 'mainCrop', 'address', 'addressDetail', 'description'];

/** 회원가입 회원정보 입력 폼. 통과하면 바로 가입한다. */
export function SignupMemberStep({ draft, onChange, initialFeedback = {}, onSubmit }: Props) {
  const notify = useToast();
  const [feedback, setFeedback] = useState<Partial<Record<SignupField, Feedback>>>(initialFeedback);
  const [addressTyping, setAddressTyping] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [optionalOpen, setOptionalOpen] = useState(() => OPTIONAL_FIELDS.some(field => draft[field]));

  const showError = (field: SignupField, message: string) => setFeedback(current => ({ ...current, [field]: { message, state: 'error' } }));

  function update(field: SignupField, value: string) {
    onChange({ ...draft, [field]: value });
    setFeedback(current => ({ ...current, [field]: undefined }));
  }

  /** 아이디·이메일 중복 확인 */
  async function checkDuplicate(field: 'username' | 'email') {
    const value = draft[field].trim();
    const label = field === 'username' ? '아이디' : '이메일';
    let message = field === 'username' ? usernameError(value) : value ? emailError(value) : '이메일을 입력하세요.';
    if (!message) {
      try {
        if (!(await checkAvailability(field, value))) message = `이미 사용 중인 ${label}입니다.`;
      } catch {
        message = '중복 확인에 실패했습니다. 다시 시도하세요.';
      }
    }
    setFeedback(current => ({
      ...current,
      [field]: message ? { message, state: 'error' } : { message: `사용할 수 있는 ${label}입니다.`, state: 'success' },
    }));
    if (message) document.getElementById(fieldId(field))?.focus();
  }

  async function handleAddressSearch() {
    try {
      const address = await searchAddress();
      onChange({ ...draft, address });
      document.getElementById(fieldId('addressDetail'))?.focus();
    } catch {
      setAddressTyping(true);
      document.getElementById(fieldId('address'))?.focus();
      notify('주소 검색 서비스를 불러오지 못해 직접 입력으로 전환했습니다.');
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const errors = Object.entries(validateDraft(draft)).filter(([, message]) => message) as [SignupField, string][];
    errors.forEach(([field, message]) => showError(field, message));
    if (errors.length) {
      if (errors.some(([field]) => OPTIONAL_FIELDS.includes(field))) setOptionalOpen(true);
      document.getElementById(fieldId(errors[0][0]))?.focus();
      return;
    }
    setSubmitting(true);
    setSaveError('');
    try {
      await onSubmit();
    } catch {
      setSaveError('가입 정보를 저장하지 못했습니다. 다시 시도하세요.');
      setSubmitting(false);
    }
  }

  /** 입력칸 공통 속성 */
  const input = (field: SignupField, hint = false) => ({
    id: fieldId(field),
    value: draft[field],
    'aria-describedby': describedBy(fieldId(field), hint),
    'aria-invalid': feedback[field]?.state === 'error' ? true : undefined,
    onChange: (event: { target: { value: string } }) => update(field, event.target.value),
  });

  return (
    <form className="login-form" noValidate onSubmit={handleSubmit}>
      <div className="signup-form-grid">
        <AuthField id={fieldId('farmName')} label="농장명" required feedback={feedback.farmName}>
          <KrdsInput {...input('farmName')} type="text" required maxLength={100} autoComplete="organization" />
        </AuthField>
        <AuthField id={fieldId('displayName')} label="대표자명" required feedback={feedback.displayName}>
          <KrdsInput {...input('displayName')} type="text" required maxLength={50} autoComplete="name" />
        </AuthField>
        <AuthField
          id={fieldId('username')}
          label="아이디"
          required
          hint="영문 소문자로 시작하는 영문 소문자·숫자 6~20자"
          feedback={feedback.username}
          action={
            <KrdsButton variant="secondary" aria-label="아이디 중복 확인" onClick={() => checkDuplicate('username')}>
              중복 확인
            </KrdsButton>
          }
        >
          <KrdsInput
            {...input('username', true)}
            type="text"
            required
            minLength={6}
            maxLength={20}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        </AuthField>
        <AuthField id={fieldId('password')} label="비밀번호" required hint="8~20자로 입력하세요." feedback={feedback.password}>
          <KrdsInput {...input('password', true)} type="password" required minLength={8} maxLength={20} autoComplete="new-password" />
        </AuthField>
        <AuthField id={fieldId('passwordConfirm')} label="비밀번호 확인" required feedback={feedback.passwordConfirm}>
          <KrdsInput {...input('passwordConfirm')} type="password" required minLength={8} maxLength={20} autoComplete="new-password" />
        </AuthField>

        <details className="signup-optional" open={optionalOpen} onToggle={event => setOptionalOpen(event.currentTarget.open)}>
          <summary>
            추가 정보 입력 <small>선택 · 가입 후 내정보에서도 입력할 수 있어요</small>
          </summary>
          <div className="signup-optional-body">
            <AuthField
              id={fieldId('email')}
              label="이메일 (선택)"
              feedback={feedback.email}
              action={
                <KrdsButton variant="secondary" aria-label="이메일 중복 확인" onClick={() => checkDuplicate('email')}>
                  중복 확인
                </KrdsButton>
              }
            >
              <KrdsInput {...input('email')} type="email" maxLength={255} autoComplete="email" />
            </AuthField>
            <AuthField id={fieldId('phone')} label="연락처 (선택)" feedback={feedback.phone}>
              <KrdsInput {...input('phone')} type="tel" maxLength={20} autoComplete="tel" />
            </AuthField>
            <AuthField id={fieldId('mainCrop')} label="주요 재배 품목 (선택)" feedback={feedback.mainCrop}>
              <KrdsInput {...input('mainCrop')} type="text" maxLength={100} />
            </AuthField>
            <AuthField
              id={fieldId('address')}
              label="농장 주소 (선택)"
              feedback={feedback.address}
              action={
                <KrdsButton variant="secondary" onClick={handleAddressSearch}>
                  주소 검색
                </KrdsButton>
              }
            >
              <KrdsInput
                {...input('address')}
                type="text"
                maxLength={255}
                placeholder="주소 검색으로 입력하세요"
                readOnly={!addressTyping}
              />
            </AuthField>
            <AuthField id={fieldId('addressDetail')} label="상세 주소 (선택)" feedback={feedback.addressDetail}>
              <KrdsInput {...input('addressDetail')} type="text" maxLength={255} autoComplete="address-line2" />
            </AuthField>
            <AuthField id={fieldId('description')} label="농장 소개 (선택)" className="signup-field-wide" feedback={feedback.description}>
              <KrdsTextarea {...input('description')} className="signup-textarea" maxLength={500} />
            </AuthField>
          </div>
        </details>
      </div>
      <div className="signup-actions">
        <KrdsButton type="submit" disabled={submitting}>
          가입하기
        </KrdsButton>
      </div>
      <p className="auth-feedback" role="alert" data-state="error">
        {saveError}
      </p>
    </form>
  );
}

/** 입력칸 id (예: signupFarmName) */
function fieldId(field: SignupField) {
  return `signup${field.charAt(0).toUpperCase()}${field.slice(1)}`;
}
