import { request } from '../../../shared/api/client';
import type { TaskTemplateResponse, TaskTemplateInput } from './types';

const BASE = '/api/task-templates';
const FALLBACK = '작업 템플릿 요청을 처리할 수 없습니다.';
const NOT_FOUND = '작업 템플릿을 찾을 수 없습니다.';
const DUPLICATE = '이미 사용 중인 템플릿 이름입니다.';

/** 내 템플릿 목록 (최근 수정순). keyword는 템플릿 이름·작업명·작업 유형·작업 내용에서 찾는다. */
export function fetchTaskTemplates(keyword?: string, signal?: AbortSignal) {
  return request<TaskTemplateResponse[]>(BASE, { query: { keyword }, fallbackMessage: FALLBACK, signal });
}

/**
 * 템플릿 이름을 쓸 수 있는지 확인한다. true면 사용 가능.
 * 수정 중에는 excludeId에 그 템플릿 ID를 넘겨 자기 이름을 중복에서 뺀다.
 * 이름이 비었거나 100자를 넘으면 400(ApiError)이 난다.
 */
export function checkTemplateNameAvailable(templateName: string, excludeId?: number, signal?: AbortSignal) {
  return request<boolean>(`${BASE}/availability`, {
    query: { templateName, excludeId },
    fallbackMessage: FALLBACK,
    signal,
  });
}

export function fetchTaskTemplate(templateId: string | number) {
  return request<TaskTemplateResponse>(`${BASE}/${encodeURIComponent(templateId)}`, {
    errorMessages: { 404: NOT_FOUND },
    fallbackMessage: FALLBACK,
  });
}

/** 등록된 템플릿 ID를 돌려준다. */
export function createTaskTemplate(input: TaskTemplateInput) {
  return request<number>(BASE, {
    method: 'POST',
    body: input,
    errorMessages: { 409: DUPLICATE },
    fallbackMessage: FALLBACK,
  });
}

/** 수정된 템플릿을 돌려준다. */
export function updateTaskTemplate(templateId: string | number, input: TaskTemplateInput) {
  return request<TaskTemplateResponse>(`${BASE}/${encodeURIComponent(templateId)}`, {
    method: 'PUT',
    body: input,
    errorMessages: { 404: NOT_FOUND, 409: DUPLICATE },
    fallbackMessage: FALLBACK,
  });
}

/** 삭제해도 이미 저장된 일지 작업은 그대로 남는다. */
export function deleteTaskTemplate(templateId: string | number) {
  return request<void>(`${BASE}/${encodeURIComponent(templateId)}`, {
    method: 'DELETE',
    errorMessages: { 404: NOT_FOUND },
    fallbackMessage: FALLBACK,
  });
}
