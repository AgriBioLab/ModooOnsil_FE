import { useRef } from 'react';

/**
 * 비동기 요청 순서를 지키기 위한 번호표.
 * 검색을 빠르게 여러 번 누르면 늦게 도착한 옛 응답이 화면을 덮어쓰지 않도록 마지막 요청만 반영한다.
 * 예) const ticket = next(); const data = await load(); if (!isLatest(ticket)) return;
 */
export function useRequestOrder() {
  const latest = useRef(0);
  return {
    next: () => ++latest.current,
    isLatest: (ticket: number) => ticket === latest.current,
  };
}
