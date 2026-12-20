import type { ReactNode } from 'react';

export interface Feedback {
  message: string;
  state: 'error' | 'success';
}

interface AuthFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  feedback?: Feedback;
  /** 입력칸 오른쪽 버튼 (중복 확인, 주소 검색 등) */
  action?: ReactNode;
  className?: string;
  /** 입력칸. id와 aria-describedby는 호출하는 쪽에서 붙인다 (signup.ts의 describedBy 참고) */
  children: ReactNode;
}

/** 회원가입 화면의 입력 한 줄: 이름표 + 입력칸 + 안내 + 오류/확인 문구 */
export function AuthField({ id, label, required, hint, feedback, action, className = '', children }: AuthFieldProps) {
  const isError = feedback?.state === 'error' && Boolean(feedback.message);
  return (
    <div className={`form-group ${isError ? 'is-error' : ''} ${className}`.trim()}>
      <label className="form-label" htmlFor={id}>
        {label}{' '}
        {required && (
          <span className="required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <div className={action ? 'auth-input-row' : 'form-conts'}>
        {children}
        {action}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="auth-hint">
          {hint}
        </p>
      )}
      <p id={`${id}-feedback`} className="auth-feedback" aria-live="polite" data-state={feedback?.state ?? 'error'}>
        {feedback?.message}
      </p>
    </div>
  );
}
