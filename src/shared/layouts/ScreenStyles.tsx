import { useEffect } from 'react';
import { useMatches } from 'react-router';
import { useBodyClass } from '../utils/useBodyClass';

/**
 * 라우트마다 정한 화면 이름(handle.screen)을 body[data-screen]에 넣는다.
 * 화면별 CSS(features/**\/*.css)는 :where(body[data-screen~="이름"]) 아래에서만 적용되므로
 * 다른 화면의 같은 클래스 이름과 섞이지 않는다. 라우트 설정은 src/router.tsx에 있다.
 */
export interface ScreenHandle {
  /** 적용할 화면 CSS 이름. 여러 개면 공백으로 구분 (예: 'auth error') */
  screen?: string;
  /** body에 붙일 클래스 (예: 로그인 화면의 signed-out-page) */
  bodyClass?: string;
  /** 브라우저 탭 제목 */
  title?: string;
}

export function ScreenStyles() {
  const matches = useMatches();
  const handle = (matches.at(-1)?.handle ?? {}) as ScreenHandle;

  useEffect(() => {
    if (handle.screen) document.body.dataset.screen = handle.screen;
    else delete document.body.dataset.screen;
  }, [handle.screen]);

  useEffect(() => {
    document.title = handle.title ? `모두의온실 | ${handle.title}` : '모두의온실';
  }, [handle.title]);

  useBodyClass(handle.bodyClass);
  return null;
}
