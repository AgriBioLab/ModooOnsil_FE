import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useConfirm } from '../../../../shared/components/confirm';
import { useToast } from '../../../../shared/components/toast';
import { Page } from '../../../../shared/layouts/Page';
import { dateOnly } from '../../../../shared/utils/date';
import { deleteDiary } from '../api';
import { DiarySummary } from '../components/DiarySummary';
import { TaskBrowser } from '../components/TaskBrowser';
import { reasonText } from '../tasks';
import { useDiary } from '../useDiary';

/** 재배일지 상세 */
export function DiaryDetailPage() {
  const { diaryId = '' } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const confirm = useConfirm();
  const { diary, error } = useDiary(diaryId);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!diary) return;
    const label = [diary.workDate, diary.planName].filter(Boolean).join(' · ');
    if (!(await confirm({ title: '재배일지 삭제', message: `‘${label}’ 일지를 삭제할까요?`, action: '삭제' }))) return;
    setDeleting(true);
    try {
      await deleteDiary(diary.diaryId);
      navigate('/cultivation-diaries');
      notify('재배일지작업을 삭제했습니다.');
    } catch (failure) {
      notify((failure as Error).message);
      setDeleting(false);
    }
  }

  const reason = diary ? reasonText(diary.stageChangeReason) : '';
  const done = diary?.tasks.filter(task => task.status === '완료').length ?? 0;
  const dates = diary
    ? [diary.createdAt && `등록일 ${dateOnly(diary.createdAt)}`, diary.updatedAt && `수정일 ${dateOnly(diary.updatedAt)}`]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <Page crumb="재배일지작업 / 상세">
      <div className="pagehead">
        <div>
          <h1>재배일지작업 상세</h1>
          {error && <p id="detailErrorMsg">{error}</p>}
        </div>
        {error && (
          <Link className="backlink" id="returnList" to="/cultivation-diaries">
            ← 재배일지작업 목록으로
          </Link>
        )}
      </div>
      {!error && (
        <div className="editor-shell">
          <section className="panel editor-summary detail-summary-card" aria-label="재배일지 요약">
            <DiarySummary {...diary} stage={diary?.growthStage} stageLabel="실제 생육단계" />
            {reason && (
              <div className="detail-meta-bar">
                <div className="detail-reason">
                  <span className="detail-reason-label">생육단계 변경 사유</span>
                  <span>{reason}</span>
                </div>
              </div>
            )}
          </section>
          <section className="panel editor-workpanel">
            <div className="panel-head">
              <p className="panel-title">작업내용</p>
              <div className="counter">
                <div>{diary ? `${diary.tasks.length}건 · 완료 ${done} / 미완료 ${diary.tasks.length - done}` : '0건'}</div>
                {dates && <div>{dates}</div>}
              </div>
            </div>
            <div className="task-body">
              <div className="diary-task-browser">
                {diary ? <TaskBrowser tasks={diary.tasks} /> : <p className="empty">작업내용을 불러오는 중입니다.</p>}
              </div>
              <div className="form-actions detail-action-bar">
                <Link className="btn" to="/cultivation-diaries">
                  목록
                </Link>
                <button type="button" className="btn" id="detailDelete" disabled={!diary || deleting} onClick={handleDelete}>
                  삭제
                </button>
                <Link className="btn main" to={`/cultivation-diaries/${diaryId}/edit`}>
                  수정
                </Link>
              </div>
            </div>
          </section>
        </div>
      )}
    </Page>
  );
}
