// 카카오(다음) 우편번호 검색 팝업. 스크립트는 처음 쓸 때 한 번만 불러온다.
const SCRIPT_URL = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

interface PostcodeResult {
  roadAddress: string;
  jibunAddress: string;
}

declare global {
  interface Window {
    daum?: { Postcode: new (options: { oncomplete: (data: PostcodeResult) => void }) => { open: () => void } };
  }
}

let loading: Promise<void> | undefined;

function loadScript() {
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = undefined;
      reject(new Error('주소 검색 서비스를 불러오지 못했습니다.'));
    };
    document.head.append(script);
  });
  return loading;
}

/** 주소 검색 팝업을 열고 선택한 주소를 돌려준다. 서비스를 쓸 수 없으면 오류를 던진다. */
export async function searchAddress(): Promise<string> {
  await loadScript();
  const Postcode = window.daum?.Postcode;
  if (!Postcode) throw new Error('주소 검색 서비스를 불러오지 못했습니다.');
  return new Promise(resolve => {
    new Postcode({ oncomplete: data => resolve(data.roadAddress || data.jibunAddress || '') }).open();
  });
}
