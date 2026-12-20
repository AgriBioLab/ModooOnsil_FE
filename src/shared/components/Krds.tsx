// KRDS(디지털 정부 디자인 시스템) 클래스를 쓰는 기본 컴포넌트.
// 스타일은 src/styles/krds.css에 있다. 버튼·입력·배지의 모양을 바꿀 때는 이 파일만 보면 된다.
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

type KrdsButtonVariant = 'primary' | 'secondary' | 'tertiary';

interface KrdsButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: KrdsButtonVariant;
}

/** KRDS 버튼 (로그인·회원가입·오류 화면) */
export function KrdsButton({ variant = 'primary', className = '', type = 'button', ...props }: KrdsButtonProps) {
  return <button type={type} className={`krds-btn medium ${variant} ${className}`.trim()} {...props} />;
}

/** KRDS 버튼 모양의 화면 이동 링크 */
export function KrdsLink({ variant = 'primary', className = '', ...props }: LinkProps & { variant?: KrdsButtonVariant }) {
  return <Link className={`krds-btn medium ${variant} ${className}`.trim()} {...props} />;
}

/** KRDS 입력칸 */
export function KrdsInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`krds-input medium ${className}`.trim()} {...props} />;
}

/** KRDS 여러 줄 입력칸 */
export function KrdsTextarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`krds-input medium ${className}`.trim()} {...props} />;
}

export type BadgeTone = 'success' | 'warning' | 'danger' | 'information' | 'gray';

/** KRDS 상태 배지. tone으로 색을 고른다. */
export function Badge({ tone, className = '', children }: { tone: BadgeTone; className?: string; children: ReactNode }) {
  return <span className={`krds-badge bg-light-${tone} ${className}`.trim()}>{children}</span>;
}

/** KRDS 단계 표시 (회원가입 1단계 → 2단계 → 3단계) */
export function StepIndicator({ steps, current, label }: { steps: string[]; current: number; label: string }) {
  return (
    <ol className="krds-step-wrap" aria-label={label}>
      {steps.map((title, index) => (
        <li key={title} className={index === current ? 'active' : undefined} aria-current={index === current ? 'step' : undefined}>
          <span>
            <span className="step">{index + 1}단계</span>
            <span className="step-tit">{title}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
