import { useState, type FormEvent } from 'react';
import { KrdsButton, KrdsInput } from '../../../shared/components/Krds';
import { useToast } from '../../../shared/components/toast';
import { AuthField, type Feedback } from './AuthField';
import { describedBy } from '../signup';

interface Props {
  businessNumber: string;
  /** requested: 인증 요청 버튼으로 접수 안내를 받았는지 */
  onChange: (businessNumber: string, requested: boolean) => void;
  requested: boolean;
  onPrevious: () => void;
  onSubmit: () => Promise<void>;
}

/** 회원가입 2단계: 농업경영체 인증 (선택). 등록번호를 넣고 인증 요청을 누르면 "인증 대기중"으로 가입한다. */
export function SignupCertificationStep({ businessNumber, onChange, requested, onPrevious, onSubmit }: Props) {
  const notify = useToast();
  const [feedback, setFeedback] = useState<Feedback | undefined>(
    requested ? { message: '인증 요청이 접수되었습니다. 관리자 승인 후 인증이 완료됩니다.', state: 'success' } : undefined,
  );
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function requestCertification() {
    if (!businessNumber.trim()) {
      setFeedback({ message: '농업경영체 등록번호를 입력하세요.', state: 'error' });
      document.getElementById('signupBusinessNumber')?.focus();
      return;
    }
    onChange(businessNumber, true);
    setFeedback({ message: '인증 요청이 접수되었습니다. 관리자 승인 후 인증이 완료됩니다.', state: 'success' });
    notify('인증 요청이 접수되었습니다. 관리자 승인 후 인증됩니다.');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSaveError('');
    try {
      await onSubmit();
    } catch {
      setSaveError('가입 정보를 저장하지 못했습니다. 다시 시도하세요.');
      setSubmitting(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <AuthField
        id="signupBusinessNumber"
        label="농업경영체 등록번호 (선택)"
        hint="등록번호를 입력해 인증을 요청하시면 관리자 승인 후 인증이 완료됩니다."
        feedback={feedback}
      >
        <KrdsInput
          id="signupBusinessNumber"
          type="text"
          inputMode="numeric"
          maxLength={20}
          aria-describedby={describedBy('signupBusinessNumber', true)}
          value={businessNumber}
          onChange={event => {
            onChange(event.target.value, false);
            setFeedback(undefined);
          }}
        />
      </AuthField>
      <div className="signup-actions">
        <KrdsButton variant="tertiary" onClick={onPrevious}>
          이전
        </KrdsButton>
        <KrdsButton variant="secondary" onClick={requestCertification}>
          인증 요청
        </KrdsButton>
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
