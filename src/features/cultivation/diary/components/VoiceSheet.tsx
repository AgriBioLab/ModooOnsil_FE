import { useEffect, useRef, useState } from 'react';

type Stage = 'ready' | 'recording' | 'analyzing' | 'done';

const STAGES: Record<Stage, { message: string; status: string; action?: string }> = {
  ready: { message: '작업 한 건의 내용과 실제 작업시간을 말해 주세요.', status: 'UI 미리보기', action: '녹음 시작' },
  recording: { message: '작업 한 건의 내용과 실제 작업시간을 말해 주세요.', status: '녹음 중', action: '녹음 종료' },
  analyzing: { message: '작업 내용을 분석하는 화면입니다.', status: '분석 중' },
  done: { message: '분석 완료 후 기존 작업 카드에 결과가 입력되는 단계입니다.', status: '화면 미리보기', action: '확인' },
};

/**
 * AI 음성 작성 시트 (MOD-40). 아직 화면 흐름만 보여 주는 미리보기다.
 * 마이크·서버 호출·저장은 하지 않는다.
 */
export function VoiceSheet({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [stage, setStage] = useState<Stage>('ready');

  // 시트는 열 때 그려지고(마운트) 닫으면 사라진다.
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (stage !== 'analyzing') return;
    const timer = window.setTimeout(() => setStage('done'), 750);
    return () => window.clearTimeout(timer);
  }, [stage]);

  const next: Partial<Record<Stage, () => void>> = {
    ready: () => setStage('recording'),
    recording: () => setStage('analyzing'),
    done: onClose,
  };
  const current = STAGES[stage];

  return (
    <dialog
      ref={dialog}
      className="diary-template-panel panel"
      aria-labelledby="diaryVoiceTitle"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="diary-template-header">
        <h2 id="diaryVoiceTitle">AI 음성 작성</h2>
        <button className="btn" type="button" onClick={onClose}>
          닫기
        </button>
      </div>
      <div>
        <p>{current.message}</p>
        <p className="diary-voice-state" role="status">
          {current.status}
        </p>
        <div className="diary-voice-actions">
          <button className="btn" type="button" onClick={onClose}>
            취소
          </button>
          {current.action && (
            <button className="btn main" type="button" autoFocus onClick={next[stage]}>
              {current.action}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
