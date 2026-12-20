import type { ReactNode } from 'react';

interface ProfileFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

/** 내정보 수정 폼의 입력 한 줄 */
export function ProfileField({ id, label, required, hint, error, className = 'field', children }: ProfileFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id}>
        {label}
        {required && (
          <>
            {' '}
            <span className="required" aria-hidden="true">
              *
            </span>
          </>
        )}
      </label>
      {children}
      {hint && (
        <p className="profile-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error !== undefined && (
        <p className="profile-error" id={`${id}-error`} aria-live="polite">
          {error}
        </p>
      )}
    </div>
  );
}
