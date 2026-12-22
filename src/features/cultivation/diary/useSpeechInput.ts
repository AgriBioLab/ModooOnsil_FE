import { useEffect, useRef, useState } from 'react';

const ERRORS: Record<string, string> = {
  'not-allowed': '마이크 사용을 허용한 뒤 다시 시도해 주세요.',
  'service-not-allowed': '마이크 사용을 허용한 뒤 다시 시도해 주세요.',
  'audio-capture': '마이크를 찾지 못했습니다.',
  'no-speech': '말소리를 듣지 못했습니다. 다시 시도해 주세요.',
};
const FALLBACK = '음성 인식을 사용할 수 없습니다. 글로 입력해 주세요.';

/** TypeScript 기본 타입에 없어 쓰는 부분만 적는다. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionConstructor = new () => Recognition;

/** Chrome·Safari는 webkit이 붙은 이름만 있을 수 있고, Firefox처럼 아예 없는 브라우저도 있다. */
function findRecognition() {
  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as Partial<Record<string, RecognitionConstructor>>;
  return window.isSecureContext ? (SpeechRecognition ?? webkitSpeechRecognition) : undefined;
}

/** 브라우저 음성 인식으로 말을 글로 바꾼다. onText에는 원래 있던 글 뒤에 말한 내용을 이어 붙인 전체 글이 온다. */
export function useSpeechInput(onText: (text: string) => void) {
  const active = useRef<Recognition>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => active.current?.abort(), []);

  function start(currentText: string) {
    const RecognitionClass = findRecognition();
    if (!RecognitionClass || active.current) return;
    const recognition = new RecognitionClass();
    const before = currentText.trim();
    recognition.lang = 'ko-KR';
    recognition.interimResults = true;
    recognition.onresult = event => {
      const spoken = Array.from(event.results, result => result[0].transcript).join('');
      onText([before, spoken.trim()].filter(Boolean).join(' '));
    };
    recognition.onerror = event => {
      if (event.error !== 'aborted') setError(ERRORS[event.error] ?? FALLBACK);
    };
    recognition.onend = () => {
      active.current = null;
      setListening(false);
    };
    setError('');
    try {
      recognition.start();
      active.current = recognition;
      setListening(true);
    } catch {
      setError(FALLBACK);
    }
  }

  // return { supported: Boolean(findRecognition()), listening, error, start, stop: () => active.current?.stop() };
  // 음성 접근 허용은 HTTPS 환경에서만 가능하여 일단 비활성화
  return { supported: false, listening, error, start, stop: () => active.current?.stop() };
}
