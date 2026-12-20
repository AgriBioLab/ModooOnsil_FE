import { request } from '../../shared/api/client';
import type { Crop, CropStandard } from './types';

export function fetchCrops() {
  return request<Crop[]>('/api/crops', { fallbackMessage: '품목 목록을 불러오지 못했습니다.' });
}

export function fetchCropStandards(cropId: string | number) {
  return request<CropStandard[]>(`/api/crops/${encodeURIComponent(cropId)}/standards`, {
    fallbackMessage: '생육 단계 기준을 불러오지 못했습니다.',
  });
}
