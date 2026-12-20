import { createContext, useContext } from 'react';

export interface ConfirmOptions {
  title: string;
  message: string;
  /** 확인 버튼 글자 (예: 삭제, 시작) */
  action: string;
  hint?: string;
  /** true면 확인 버튼을 빨간색(위험)으로 표시한다. 기본 true */
  danger?: boolean;
}

export type Confirm = (options: ConfirmOptions) => Promise<boolean>;

export const ConfirmContext = createContext<Confirm | null>(null);

/**
 * 하단 확인 시트를 띄우고 사용자가 확인을 눌렀는지 돌려준다.
 * 예) if (await confirm({ title: '온실 삭제', message: '삭제할까요?', action: '삭제' })) { ... }
 */
export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm은 ConfirmProvider 안에서만 쓸 수 있습니다.');
  return confirm;
}
