import { request, type PageResponse } from '../../shared/api/client';
import type { EnvironmentIssue, EnvironmentReading, IssueFilters, IssueStatus } from './types';

const historyPath = (planId: string) => `/api/cultivation-plans/${encodeURIComponent(planId)}/environment-history`;

/** 가장 최근 측정값. 측정 기록이 없으면 null일 수 있다. */
export function fetchLatestReading(planId: string) {
  return request<EnvironmentReading | null>(`${historyPath(planId)}/latest`);
}

/** 기간을 비워 두면 전체 기간을 불러온다. */
export function fetchReadings(planId: string, startDate: string, endDate: string) {
  return request<EnvironmentReading[]>(historyPath(planId), { query: { startDate, endDate } });
}

export function fetchIssues() {
  return request<EnvironmentIssue[]>('/api/environment-issues');
}

/** 조치 상태 'all'은 전체를 뜻하므로 서버에 보내지 않는다. */
export function fetchIssuePage(filters: IssueFilters, page: number) {
  const issueStatus = filters.issueStatus === 'all' ? '' : filters.issueStatus;
  return request<PageResponse<EnvironmentIssue>>('/api/environment-issues/page', {
    query: { planId: filters.planId, issueStatus, page, size: 10 },
    fallbackMessage: '환경 이슈를 불러오지 못했습니다.',
  });
}

export function fetchIssue(issueId: number) {
  return request<EnvironmentIssue>(`/api/environment-issues/${issueId}`);
}

export function saveIssueAction(issueId: number, issueStatus: IssueStatus, actionContent: string) {
  return request<EnvironmentIssue>(`/api/environment-issues/${issueId}`, {
    method: 'PUT',
    body: { issueStatus, actionContent },
    fallbackMessage: '환경 이슈 조치 저장에 실패했습니다.',
  });
}
