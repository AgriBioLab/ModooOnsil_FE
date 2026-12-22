import { Link } from 'react-router';
import { Badge } from '../../../../shared/components/Krds';
import type { DiarySummary } from '../types';
import { DiaryPreview } from './DiaryPreview';

/** 목록과 달력의 선택 일자가 공유하는 재배일지 상세 링크 카드. */
export function DiaryCard({ diary }: { diary: DiarySummary }) {
  const date = diary.workedAt.slice(0, 10);
  const plan = diary.planName || '—';

  return (
    <Link className="diary-card" to={`/cultivation-diaries/${diary.diaryId}`} aria-label={`${date} ${plan} 일지 상세`}>
      <div className="diary-card-heading">
        <time dateTime={date}>{date}</time>
        <strong>{plan}</strong>
      </div>
      <dl className="diary-card-facts">
        <div><dt className="sr-only">온실명</dt><dd>{diary.greenhouseName || '—'}</dd></div>
        <div><dt className="sr-only">생육단계</dt><dd>{diary.growthStage || '—'}</dd></div>
        <div><dt className="sr-only">품목명</dt><dd>{diary.cropName || '—'}</dd></div>
        <div><dt className="sr-only">품종명</dt><dd>{diary.varietyName || '—'}</dd></div>
      </dl>
      <DiaryPreview diaryId={diary.diaryId} />
      <div className="diary-card-count">
        <Badge tone="gray">작업 {diary.taskCount}건</Badge>
        <Badge tone={diary.incompleteTaskCount > 0 ? 'warning' : 'gray'}>미완료 {diary.incompleteTaskCount}건</Badge>
      </div>
    </Link>
  );
}
