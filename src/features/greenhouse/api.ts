import { request, type PageResponse } from '../../shared/api/client';
import type { Greenhouse, GreenhouseFilters, GreenhouseInput } from './types';

const BASE = '/api/greenhouses';

export function fetchGreenhouses() {
  return request<Greenhouse[]>(BASE, { fallbackMessage: '온실 목록을 불러오지 못했습니다.' });
}

export function fetchGreenhousePage(filters: GreenhouseFilters, page: number, signal?: AbortSignal) {
  return request<PageResponse<Greenhouse>>(`${BASE}/page`, {
    query: { ...filters, page },
    signal,
    fallbackMessage: '온실 목록을 불러오지 못했습니다.',
  });
}

export function fetchGreenhouse(id: string) {
  return request<Greenhouse>(`${BASE}/${encodeURIComponent(id)}`, { fallbackMessage: '온실 정보를 불러오지 못했습니다.' });
}

export function saveGreenhouse(input: GreenhouseInput, id?: string) {
  return request<Greenhouse>(id ? `${BASE}/${encodeURIComponent(id)}` : BASE, {
    method: id ? 'PUT' : 'POST',
    body: input,
    fallbackMessage: '온실 정보를 저장하지 못했습니다.',
  });
}

export function deleteGreenhouse(id: string) {
  return request<void>(`${BASE}/${encodeURIComponent(id)}`, { method: 'DELETE', fallbackMessage: '온실을 삭제하지 못했습니다.' });
}
