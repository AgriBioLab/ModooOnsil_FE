// 회원가입 입력값과 검사 규칙

export interface SignupDraft {
  farmName: string;
  displayName: string;
  username: string;
  password: string;
  passwordConfirm: string;
  email: string;
  phone: string;
  mainCrop: string;
  address: string;
  addressDetail: string;
  description: string;
}

export type SignupField = keyof SignupDraft;

export const EMPTY_DRAFT: SignupDraft = {
  farmName: '',
  displayName: '',
  username: '',
  password: '',
  passwordConfirm: '',
  email: '',
  phone: '',
  mainCrop: '',
  address: '',
  addressDetail: '',
  description: '',
};

/** 영문 소문자로 시작하는 영문 소문자·숫자 6~20자 */
const USERNAME_PATTERN = /^[a-z][a-z0-9]{5,19}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

export function usernameError(username: string) {
  if (!username.trim()) return '아이디를 입력하세요.';
  return USERNAME_PATTERN.test(username.trim()) ? '' : '아이디 형식을 확인하세요.';
}

export function emailError(email: string) {
  return email.trim() && !EMAIL_PATTERN.test(email.trim()) ? '이메일 주소 형식을 확인하세요.' : '';
}

/** 1단계 "다음"을 누를 때 검사. 값이 오류 문구인 항목만 문제가 있다. */
export function validateDraft(draft: SignupDraft): Partial<Record<SignupField, string>> {
  return {
    farmName: draft.farmName.trim() ? '' : '농장명을 입력하세요.',
    displayName: draft.displayName.trim() ? '' : '대표자명을 입력하세요.',
    username: usernameError(draft.username),
    password: draft.password.length >= 8 && draft.password.length <= 20 ? '' : '비밀번호를 8~20자로 입력하세요.',
    passwordConfirm: draft.passwordConfirm && draft.passwordConfirm === draft.password ? '' : '비밀번호와 같은 값을 입력하세요.',
    email: emailError(draft.email),
  };
}

/** 빈 문자열은 null로 보낸다 (선택 항목) */
export const optional = (value: string) => value.trim() || null;

/** 입력칸의 aria-describedby 값. AuthField의 안내(-hint)·오류(-feedback) 문구 id와 맞춘다. */
export const describedBy = (id: string, hint?: boolean) => (hint ? `${id}-hint ${id}-feedback` : `${id}-feedback`);
