import { request, type PageResponse } from '../../../shared/api/client';
import type { DiaryDetail, DiaryFilters, DiaryPlan, DiarySummary, DiaryTaskInput, DiaryTaskResponse, StageOptions } from './types';

const BASE = '/api/cultivation-diaries';
const FALLBACK = '재배일지 요청을 처리할 수 없습니다.';

export function fetchDiaries() {
  return request<DiarySummary[]>(BASE, { fallbackMessage: FALLBACK });
}

export function fetchDiaryPage(filters: Partial<DiaryFilters>, page: number) {
  return request<PageResponse<DiarySummary>>(`${BASE}/page`, { query: { ...filters, page }, fallbackMessage: FALLBACK });
}

export function fetchDiary(id: string | number) {
  return request<{ diary: DiaryDetail; tasks: DiaryTaskResponse[] }>(`${BASE}/${encodeURIComponent(id)}`, {
    fallbackMessage: FALLBACK,
  });
}

export function deleteDiary(id: string | number) {
  return request<void>(`${BASE}/${encodeURIComponent(id)}`, { method: 'DELETE', fallbackMessage: FALLBACK });
}

export interface CreateDiaryInput {
  planId: number;
  workedDate: string;
  growthStage: string;
  stageChangeReason: string;
  tasks: DiaryTaskInput[];
}

export function createDiary(input: CreateDiaryInput) {
  return request<{ diaryId: number }>(BASE, { method: 'POST', body: input, fallbackMessage: FALLBACK });
}

/** 수정은 작업 목록만 바꿀 수 있다. */
export function updateDiaryTasks(id: string | number, tasks: DiaryTaskInput[]) {
  return request<void>(`${BASE}/${encodeURIComponent(id)}/tasks`, { method: 'PUT', body: { tasks }, fallbackMessage: FALLBACK });
}

/** 일지를 등록할 수 있는 작기 (진행 중이고 실제 시작일이 있는 작기) */
export function fetchDiaryPlans() {
  return request<DiaryPlan[]>(`${BASE}/plans`, { fallbackMessage: FALLBACK });
}

export function fetchStageOptions(planId: number, workedDate: string) {
  return request<StageOptions>(`${BASE}/plans/${planId}/stages`, { query: { workedDate }, fallbackMessage: FALLBACK });
}
