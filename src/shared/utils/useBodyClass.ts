import { useEffect } from 'react';

/** 화면이 떠 있는 동안 body에 클래스를 붙인다. (예: 메뉴가 열리면 drawer-open) */
export function useBodyClass(className: string | undefined, active = true) {
  useEffect(() => {
    if (!className || !active) return;
    const names = className.split(/\s+/).filter(Boolean);
    document.body.classList.add(...names);
    return () => document.body.classList.remove(...names);
  }, [className, active]);
}
