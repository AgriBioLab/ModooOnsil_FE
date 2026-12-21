import axios from 'axios';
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
  /** 응답을 기다릴 시간(ms). 기본 10초. 사진 업로드처럼 오래 걸리는 요청만 늘린다. */
  timeout?: number;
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

/** 공통 설정을 담은 axios 인스턴스를 만든다. */
function createHttp() {
  const instance = axios.create({
    timeout: 10000,
    headers: { Accept: 'application/json' },
  });
  instance.interceptors.request.use(config => {
    const token = tokenStorage.get();
    if (token) config.headers.Authorization = token;
    return config;
  });
  return instance;
}

export const http = createHttp();

function readAxiosErrorMessage(body: unknown) {
  if (typeof body !== 'object' || body === null) return '';
  if ('detail' in body && typeof body.detail === 'string' && body.detail) return body.detail;
  if ('message' in body && typeof body.message === 'string' && body.message) return body.message;
  return '';
}

/**
 * BE API를 호출하고 JSON 응답을 돌려준다.
 * - 401: 로그인 화면으로 보낸다.
 * - 그 밖의 실패: ApiError를 던진다.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, errorMessages = {}, fallbackMessage = '요청을 처리하지 못했습니다.', signal, timeout } = options;

  return http
    .request<T>({
      method,
      url: path + toQueryString(query),
      data: body,
      signal,
      timeout,
    })
    .then(response => {
      return (response.data === '' ? undefined : response.data) as T;
    })
    .catch(error => {
      if (axios.isCancel(error)) throw error;

      if (axios.isAxiosError(error) && error.response) {
        const { status, data } = error.response;

        if (status === 401) {
          tokenStorage.clear();
          onUnauthorized();
          throw new ApiError(401, '로그인이 필요합니다.');
        }

        throw new ApiError(status, readAxiosErrorMessage(data) || errorMessages[status] || fallbackMessage);
      }

      throw new ApiError(0, fallbackMessage); // 시간 초과, 네트워크 끊김
    });
}

/** 목록 페이지 응답 (BE PageResponse) */
export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
}
