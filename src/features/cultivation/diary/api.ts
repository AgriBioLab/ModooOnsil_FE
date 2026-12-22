import { request, type PageResponse } from '../../../shared/api/client';
import type {
  DiaryDetail,
  DiaryFilters,
  DiaryPlan,
  DiarySummary,
  DiaryTaskInput,
  DiaryTaskResponse,
  StageOptions,
  TaskDraftResponse,
  TaskImageResponse,
} from './types';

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

/** 응답의 taskIds는 보낸 작업 순서와 같다. 새 작업에 사진을 올릴 때 이 ID를 쓴다. */
export function createDiary(input: CreateDiaryInput) {
  return request<{ diaryId: number; taskIds: number[] }>(BASE, { method: 'POST', body: input, fallbackMessage: FALLBACK });
}

/** 수정은 작업 목록만 바꿀 수 있다. 목록에서 뺀 작업은 그 사진과 함께 지워진다. 응답의 taskIds는 보낸 작업 순서와 같다. */
export function updateDiaryTasks(id: string | number, tasks: DiaryTaskInput[]) {
  return request<{ taskIds: number[] }>(`${BASE}/${encodeURIComponent(id)}/tasks`, {
    method: 'PUT',
    body: { tasks },
    fallbackMessage: FALLBACK,
  });
}

/** BE가 Gemini를 최대 15초 기다리므로 기본 10초보다 길게 둔다. */
const AI_DRAFT_TIMEOUT = 30000;

/** 글을 작업 초안으로 바꾼다. 저장하지 않는다. */
export function createTaskDrafts(workedDate: string, text: string, signal?: AbortSignal) {
  return request<TaskDraftResponse>(`${BASE}/task-drafts`, {
    method: 'POST',
    body: { workedDate, text },
    signal,
    timeout: AI_DRAFT_TIMEOUT,
    fallbackMessage: 'AI 분석에 실패했습니다. 다시 시도하거나 직접 입력하세요.',
  });
}

const PHOTO_FALLBACK = '작업 사진 요청을 처리할 수 없습니다.';
/** 사진은 크기가 커서 기본 10초보다 오래 기다린다. */
const PHOTO_UPLOAD_TIMEOUT = 60000;

/** 일지의 사진 전체 (작업 시간 순, 같은 작업 안에서는 올린 순) */
export function fetchDiaryImages(diaryId: string | number) {
  return request<TaskImageResponse[]>(`${BASE}/${encodeURIComponent(diaryId)}/images`, { fallbackMessage: PHOTO_FALLBACK });
}

/** 작업에 사진을 올린다. 응답은 그 작업의 사진 전체다. */
export function uploadTaskImages(diaryId: string | number, taskId: number, files: File[]) {
  // FormData를 보내면 axios가 Content-Type(multipart/form-data)을 알아서 붙인다.
  const form = new FormData();
  files.forEach(file => form.append('files', file));
  return request<TaskImageResponse[]>(`${BASE}/${encodeURIComponent(diaryId)}/tasks/${taskId}/images`, {
    method: 'POST',
    body: form,
    timeout: PHOTO_UPLOAD_TIMEOUT,
    errorMessages: {
      409: '사진은 일지당 최대 10장까지 올릴 수 있습니다.',
      413: '사진은 한 장에 10MB, 한 번에 50MB까지 올릴 수 있습니다.',
    },
    fallbackMessage: PHOTO_FALLBACK,
  });
}

export function deleteTaskImage(diaryId: string | number, imageId: number) {
  return request<void>(`${BASE}/${encodeURIComponent(diaryId)}/images/${imageId}`, {
    method: 'DELETE',
    fallbackMessage: PHOTO_FALLBACK,
  });
}

/** 일지를 등록할 수 있는 작기 (진행 중이고 실제 시작일이 있는 작기) */
export function fetchDiaryPlans() {
  return request<DiaryPlan[]>(`${BASE}/plans`, { fallbackMessage: FALLBACK });
}

export function fetchStageOptions(planId: number, workedDate: string) {
  return request<StageOptions>(`${BASE}/plans/${planId}/stages`, { query: { workedDate }, fallbackMessage: FALLBACK });
}
