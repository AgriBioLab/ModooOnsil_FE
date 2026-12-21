import axios from 'axios';
import { ApiError, request, http } from '../api/client';
import { tokenStorage } from '../api/token';
import type { Member } from './types';

/** 현재 로그인한 회원. 로그인하지 않았으면 null */
export async function fetchCurrentMember(): Promise<Member | null> {
  if (!tokenStorage.get()) return null; // 토큰이 없으면 물어볼 것도 없이 로그인 전

  return http
    .request<Member>({
      method: 'GET',
      url: '/api/auth/me',
    })
    .then(response => {
      return response.data;
    })
    .catch(error => {
      if (axios.isAxiosError(error) && error.response) {
        const { status } = error.response;

        if (status === 401) {
          tokenStorage.clear();
          return null;
        }
      }
      throw new ApiError(0, '회원 정보를 불러오지 못했습니다.');
    });
}

/** 로그인. 성공하면 응답 헤더의 토큰을 저장한다. 아이디·비밀번호가 틀리면 ApiError(401) */
export async function login(username: string, password: string) {
  const authorization = await http
    .request<void>({
      method: 'POST',
      url: '/api/auth/login',
      data: { username, password },
    })
    .then(response => {
      const authorization = response.headers['authorization'];

      if (!authorization) throw new ApiError(response.status, '로그인하지 못했습니다. 잠시 후 다시 시도하세요.');

      return authorization as string;
    })
    .catch(error => {
      if (axios.isAxiosError(error) && error.response) {
        const { status } = error.response;

        if (status === 401) throw new ApiError(status, '아이디와 비밀번호를 확인하세요.');
      }

      throw new ApiError(400, '로그인하지 못했습니다. 잠시 후 다시 시도하세요.');
    });

  tokenStorage.save(authorization);
}

export async function logout() {
  await request<void>('/api/auth/logout', { method: 'POST' });
  tokenStorage.clear();
}
