import { request, type PageResponse, type RequestOptions } from '../../../shared/api/client';
import type { Plan, PlanFilters, PlanInput, PlanSummary } from './types';

const BASE = '/api/cultivation-plans';

const PLAN_ERRORS = {
  400: '입력값을 확인해 주세요.',
  404: '작기계획을 찾을 수 없습니다.',
  409: '현재 상태에서 요청을 처리할 수 없습니다.',
};

const planRequest = <T>(path: string, options: RequestOptions = {}) => request<T>(BASE + path, { errorMessages: PLAN_ERRORS, ...options });

export const fetchPlans = () => planRequest<PlanSummary[]>('');

export const fetchPlanPage = (filters: PlanFilters, page: number) =>
  planRequest<PageResponse<PlanSummary>>('/page', { query: { ...filters, page } });

export const fetchPlan = (id: string) => planRequest<Plan>(`/${encodeURIComponent(id)}`);

export const savePlan = (input: PlanInput, id?: string) =>
  planRequest<Plan>(id ? `/${encodeURIComponent(id)}` : '', { method: id ? 'PUT' : 'POST', body: input });

export const deletePlan = (id: string) => planRequest<void>(`/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const startPlan = (id: string) => planRequest<Plan>(`/${encodeURIComponent(id)}/start`, { method: 'POST' });

export const endPlan = (id: string, endReason: string) =>
  planRequest<Plan>(`/${encodeURIComponent(id)}/end`, { method: 'POST', body: { endReason } });
