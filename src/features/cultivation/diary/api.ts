import { request, type PageResponse } from '../../../shared/api/client';
import type {
  DiaryDetail,
  DiaryFilters,
  DiaryPlan,
  DiarySummary,
  DiaryTaskInput,
  DiaryTaskResponse,
  StageOptions,
  TaskTemplateInput,
  TaskTemplateResponse,
} from './types';

const BASE = '/api/cultivation-diaries';
const FALLBACK = '재배일지 요청을 처리할 수 없습니다.';
const TEMPLATE_BASE = '/api/task-templates';
const TEMPLATE_FALLBACK = '작업 템플릿 요청을 처리할 수 없습니다.';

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

/** 내 작업 템플릿 (최근 수정·등록한 순서). 검색어가 없으면 전체 */
export function fetchTemplates(keyword = '') {
  return request<TaskTemplateResponse[]>(TEMPLATE_BASE, { query: { keyword }, fallbackMessage: TEMPLATE_FALLBACK });
}

/** 템플릿 이름 사용 가능 여부 (true면 사용 가능). 수정할 때는 excludeId로 자기 자신을 뺀다. */
export function isTemplateNameAvailable(templateName: string, excludeId?: number) {
  return request<boolean>(`${TEMPLATE_BASE}/availability`, {
    query: { templateName, excludeId },
    fallbackMessage: TEMPLATE_FALLBACK,
  });
}

export function fetchTemplate(id: number) {
  return request<TaskTemplateResponse>(`${TEMPLATE_BASE}/${id}`, { fallbackMessage: TEMPLATE_FALLBACK });
}

/** 등록한 템플릿 ID를 돌려준다. 이름이 이미 있으면 ApiError(409) */
export function createTemplate(input: TaskTemplateInput) {
  return request<number>(TEMPLATE_BASE, { method: 'POST', body: input, fallbackMessage: TEMPLATE_FALLBACK });
}

/** 모든 항목을 보낸 값으로 바꾼다. 이름이 이미 있으면 ApiError(409) */
export function updateTemplate(id: number, input: TaskTemplateInput) {
  return request<TaskTemplateResponse>(`${TEMPLATE_BASE}/${id}`, { method: 'PUT', body: input, fallbackMessage: TEMPLATE_FALLBACK });
}

export function deleteTemplate(id: number) {
  return request<void>(`${TEMPLATE_BASE}/${id}`, { method: 'DELETE', fallbackMessage: TEMPLATE_FALLBACK });
}
