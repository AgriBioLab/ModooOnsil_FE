import { tokenStorage } from './token';

/** API 요청이 실패했을 때 던지는 오류. status로 409 같은 경우를 구분할 수 있다. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** 로그인이 풀렸을 때(401) 실행할 동작. AuthProvider가 등록한다. */
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

type Query = Record<string, string | number | null | undefined>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Query;
  /** 상태 코드별 오류 문구. BE가 문구(detail/message)를 주면 그 문구를 먼저 쓴다. */
  errorMessages?: Partial<Record<number, string>>;
  /** 그 밖의 실패에 쓸 기본 문구 */
  fallbackMessage?: string;
  signal?: AbortSignal;
}

/** 빈 값은 빼고 쿼리 문자열을 만든다. */
export function toQueryString(query?: Query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** fetch에 로그인 토큰을 붙인다. 401이면 저장된 토큰을 지운다. */
export async function apiFetch(url: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = tokenStorage.get();
  if (token) headers.set('Authorization', token);
  const response = await fetch(url, { ...init, headers });
  if (response.status === 401) tokenStorage.clear();
  return response;
}

async function readErrorMessage(response: Response) {
  const body = await response.json().catch(() => null);
  if (body && typeof body.detail === 'string' && body.detail) return body.detail;
  if (body && typeof body.message === 'string' && body.message) return body.message;
  return '';
}

/**
 * BE API를 호출하고 JSON 응답을 돌려준다.
 * - 401: 로그인 화면으로 보낸다.
 * - 그 밖의 실패: ApiError를 던진다.
 * - 204(본문 없음): undefined를 돌려준다.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, errorMessages = {}, fallbackMessage = '요청을 처리하지 못했습니다.', signal } = options;
  const headers: HeadersInit = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await apiFetch(path + toQueryString(query), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });

  if (response.status === 401) {
    onUnauthorized();
    throw new ApiError(401, '로그인이 필요합니다.');
  }
  if (!response.ok) {
    const message = (await readErrorMessage(response)) || errorMessages[response.status] || fallbackMessage;
    throw new ApiError(response.status, message);
  }
  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return undefined as T;
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** 목록 페이지 응답 (BE PageResponse) */
export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
}
