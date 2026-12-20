import { createContext, useContext } from 'react';

export type Notify = (message: string) => void;

export const ToastContext = createContext<Notify | null>(null);

/** 화면 아래에 잠깐 알림 문구를 띄운다. 예) const notify = useToast(); notify('저장했습니다.') */
export function useToast(): Notify {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast는 ToastProvider 안에서만 쓸 수 있습니다.');
  return notify;
}
