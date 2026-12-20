// 로그인 토큰(JWT) 보관. 로그인 응답의 Authorization 헤더 값("Bearer ...")을 그대로 저장한다.
const TOKEN_KEY = 'modooonsil.token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  save: (authorization: string) => localStorage.setItem(TOKEN_KEY, authorization),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};
