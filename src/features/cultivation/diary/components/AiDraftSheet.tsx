import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createTaskDrafts } from '../api';
import { AI_TEXT_LIMIT, type TaskDraft, type TaskDraftResponse } from '../types';
import { useSpeechInput } from '../useSpeechInput';

interface Props {
  workDate: string;
  onClose: () => void;
  /** 분석이 끝나 작업을 찾았을 때 한 번 부른다. */
  onDrafts: (drafts: TaskDraft[]) => void;
}

/** AI 작성 시트 (MOD-40): 글·음성 입력 → 분석 → 작업 카드 추가 결과 */
export function AiDraftSheet({ workDate, onClose, onDrafts }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<AbortController>(null);
  const [text, setText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TaskDraftResponse>();
  const speech = useSpeechInput(spoken => setText(spoken.slice(0, AI_TEXT_LIMIT)));

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => pending.current?.abort();
  }, []);

  async function analyze(event: FormEvent) {
    event.preventDefault();
    if (analyzing || speech.listening || !text.trim()) return;
    const controller = new AbortController();
    pending.current = controller;
    setAnalyzing(true);
    setError('');
    setResult(undefined);
    try {
      const response = await createTaskDrafts(workDate, text.trim(), controller.signal);
      if (controller.signal.aborted) return;
      setResult(response);
      if (response.tasks.length > 0) onDrafts(response.tasks);
    } catch (failure) {
      if (!controller.signal.aborted) setError((failure as Error).message);
    } finally {
      if (!controller.signal.aborted) setAnalyzing(false);
    }
  }

  function toggleSpeech() {
    setError('');
    if (speech.listening) speech.stop();
    else speech.start(text);
  }

  const added = result?.tasks.length ?? 0;
  const message = error || speech.error;

  return (
    <dialog
      ref={dialog}
      className="diary-template-panel panel"
      aria-labelledby="diaryAiTitle"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="diary-template-header">
        <h2 id="diaryAiTitle">AI 작성</h2>
        <button className="btn" type="button" onClick={onClose}>
          닫기
        </button>
      </div>
      {added > 0 ? (
        <div>
          <p className="diary-voice-state" role="status">
            작업 {added}건을 추가했습니다. 내용을 확인한 뒤 저장해 주세요.
          </p>
          <Warnings result={result} />
          <div className="diary-voice-actions">
            <button className="btn main" type="button" autoFocus onClick={onClose}>
              확인
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={analyze}>
          <label htmlFor="diaryAiText">
            한 일을 {speech.supported ? '말하거나 적어' : '적어'} 주세요. 여러 작업을 한 번에 적어도 됩니다.
          </label>
          <textarea
            id="diaryAiText"
            className="ctrl textarea diary-ai-text"
            rows={5}
            maxLength={AI_TEXT_LIMIT}
            placeholder="예) 오전 9시에 양액 관수하고 오후 3시에 흰가루병 방제함"
            readOnly={analyzing || speech.listening}
            value={text}
            onChange={event => setText(event.target.value)}
          />
          <span className="diary-content-count">
            {text.length} / {AI_TEXT_LIMIT}자
          </span>
          {(analyzing || speech.listening) && (
            <p className="diary-voice-state" role="status">
              {analyzing ? '작업 내용을 분석하고 있습니다.' : '듣고 있습니다. 말을 마치면 자동으로 멈춥니다.'}
            </p>
          )}
          {message && (
            <p className="errorbox" role="alert">
              {message}
            </p>
          )}
          {result && (
            <p className="diary-voice-state" role="status">
              추가할 작업을 찾지 못했습니다. 내용을 고쳐 다시 시도해 주세요.
            </p>
          )}
          <Warnings result={result} />
          <div className="diary-voice-actions">
            {speech.supported && (
              <button className="btn" type="button" disabled={analyzing} onClick={toggleSpeech}>
                {speech.listening ? '말하기 종료' : '음성으로 입력'}
              </button>
            )}
            <button className="btn main" type="submit" disabled={analyzing || speech.listening || !text.trim()}>
              {analyzing ? '분석 중' : '작업 만들기'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

function Warnings({ result }: { result?: TaskDraftResponse }) {
  if (!result?.warnings.length) return null;
  return (
    <ul className="diary-ai-warnings" aria-label="확인할 내용">
      {result.warnings.map((warning, index) => (
        <li key={index}>
          {warning.message}
          {warning.sourceText && <span className="muted small">“{warning.sourceText}”</span>}
        </li>
      ))}
    </ul>
  );
}
