import { useEffect, useState } from 'react';
import type { PageResponse } from '../api/client';

type Loader<F, T> = (filters: F, page: number) => Promise<PageResponse<T>>;

/**
 * 검색 조건 + 쪽 번호로 목록을 불러오는 훅 (재배일지·작기·온실·환경 이슈 목록 공통).
 * - search(조건): 1쪽부터 다시 검색
 * - goTo(쪽): 다른 쪽으로 이동
 * - reload(): 같은 조건·쪽으로 다시 불러오기 (저장 후 등)
 * 늦게 도착한 이전 응답은 버리고, 없는 쪽이면 마지막 쪽으로 옮긴다.
 */
export function usePagedList<F, T>(load: Loader<F, T>, initialFilters: F) {
  const [query, setQuery] = useState({ filters: initialFilters, page: 1 });
  const [data, setData] = useState<PageResponse<T>>();
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    load(query.filters, query.page)
      .then(result => {
        if (!current) return;
        if (result.totalPages && query.page > result.totalPages) {
          setQuery(previous => ({ ...previous, page: result.totalPages }));
          return;
        }
        setData(result);
        setError('');
      })
      .catch((failure: Error) => {
        if (!current) return;
        setData(undefined);
        setError(failure.message);
      });
    return () => {
      current = false;
    };
  }, [load, query]);

  return {
    data,
    error,
    loading: !data && !error,
    filters: query.filters,
    search: (filters: F) => setQuery({ filters, page: 1 }),
    goTo: (page: number) => setQuery(previous => ({ ...previous, page })),
    reload: () => setQuery(previous => ({ ...previous })),
  };
}
