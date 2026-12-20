import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Badge } from '../../../../shared/components/Krds';
import { useToast } from '../../../../shared/components/toast';
import { WEEKDAYS, addMonths, monthGrid, monthOf, toIsoDate } from '../../../../shared/utils/date';
import { fetchDiaryPage } from '../api';
import type { DiaryFilters, DiarySummary } from '../types';

/** 달력에 불러올 최대 쪽 수 (쪽당 10건 기준 100건) */
const MAX_PAGES = 10;

async function fetchAllDiaries(filters: Partial<DiaryFilters>) {
  const items: DiarySummary[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await fetchDiaryPage(filters, page);
    items.push(...result.items);
    if (page >= (result.totalPages || 1)) break;
  }
  return items;
}

const tone = (diary: DiarySummary) => (diary.incompleteTaskCount > 0 ? 'warning' : 'success');
const sum = (diaries: DiarySummary[], key: 'taskCount' | 'incompleteTaskCount') =>
  diaries.reduce((total, diary) => total + (diary[key] || 0), 0);

interface Props {
  filters: Partial<DiaryFilters>;
  onTotalChange: (total: number) => void;
}

/** 재배일지 달력 보기: 날짜별 일지 수 · 선택한 날의 일지 목록 */
export function DiaryCalendar({ filters, onTotalChange }: Props) {
  const notify = useToast();
  const [diaries, setDiaries] = useState<DiarySummary[]>([]);
  const [month, setMonth] = useState(() => monthOf(toIsoDate(new Date())));
  const [selected, setSelected] = useState('');

  useEffect(() => {
    let active = true;
    fetchAllDiaries(filters)
      .then(items => {
        if (!active) return;
        setDiaries(items);
        onTotalChange(items.length);
        // 처음에는 가장 최근 일지가 있는 달을 보여 준다.
        const latest = items[0]?.workedAt.slice(0, 10);
        if (latest) {
          setMonth(monthOf(latest));
          setSelected(latest);
        }
      })
      .catch((failure: Error) => notify(failure.message));
    return () => {
      active = false;
    };
  }, [filters, notify, onTotalChange]);

  const byDate = useMemo(() => {
    const map = new Map<string, DiarySummary[]>();
    for (const diary of diaries) {
      const date = diary.workedAt.slice(0, 10);
      map.set(date, [...(map.get(date) ?? []), diary]);
    }
    return map;
  }, [diaries]);

  const monthPrefix = toIsoDate(month).slice(0, 7);
  const monthDiaries = diaries.filter(diary => diary.workedAt.startsWith(monthPrefix));
  const today = toIsoDate(new Date());
  // 선택한 날짜가 보이는 달에 없으면 그 달의 첫 일지 날짜(없으면 오늘 또는 1일)를 고른다.
  const selectedDate = selected.startsWith(monthPrefix)
    ? selected
    : monthDiaries[0]?.workedAt.slice(0, 10) || (today.startsWith(monthPrefix) ? today : `${monthPrefix}-01`);
  const dayDiaries = byDate.get(selectedDate) ?? [];

  return (
    <div className="diary-calendar-layout">
      <div className="panel">
        <div className="diary-calendar-toolbar">
          <div className="diary-month-navigation">
            <button type="button" className="btn diary-month-button" aria-label="이전 달" onClick={() => setMonth(addMonths(month, -1))}>
              ‹
            </button>
            <h2>
              {month.getFullYear()}년 {month.getMonth() + 1}월
            </h2>
            <button type="button" className="btn diary-month-button" aria-label="다음 달" onClick={() => setMonth(addMonths(month, 1))}>
              ›
            </button>
          </div>
          <button
            type="button"
            className="btn xs"
            onClick={() => {
              setMonth(monthOf(today));
              setSelected(today);
            }}
          >
            오늘
          </button>
        </div>
        <div className="diary-month-summary">
          <span>이달의 재배일지 {monthDiaries.length}건</span>
          <div className="diary-calendar-legend">
            <span className="is-complete">완료</span>
            <span className="is-incomplete">미완료 포함</span>
          </div>
        </div>
        <div className="diary-calendar-weekdays" aria-hidden="true">
          {WEEKDAYS.map(day => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="diary-calendar-grid">
          {monthGrid(month, 6).map(cell => {
            const list = byDate.get(cell.iso) ?? [];
            const tasks = sum(list, 'taskCount');
            const incomplete = sum(list, 'incompleteTaskCount');
            const classes = [
              'diary-calendar-day',
              !cell.inMonth && 'is-outside',
              cell.iso === today && 'is-today',
              cell.iso === selectedDate && 'is-selected',
            ];
            return (
              <button key={cell.iso} type="button" className={classes.filter(Boolean).join(' ')} onClick={() => setSelected(cell.iso)}>
                <span className="diary-day-number">{cell.day}</span>
                {list.length > 0 && <span className="diary-day-count">{list.length}건</span>}
                <div className="diary-day-previews">
                  {list.slice(0, 2).map(diary => (
                    <Badge key={diary.diaryId} tone={tone(diary)} className="diary-type-badge">
                      {diary.greenhouseName}
                    </Badge>
                  ))}
                  {list.length > 2 && <span className="diary-day-more">+{list.length - 2}건 더보기</span>}
                </div>
                {tasks > 0 && (
                  <span className="diary-day-status">
                    작업 {tasks}
                    {incomplete > 0 && ` (미완료 ${incomplete})`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="diary-calendar-foot">
          <span>날짜를 선택하면 오른쪽에서 해당 일자의 재배일지·작업 내역을 확인할 수 있습니다.</span>
        </div>
      </div>

      <aside className="panel diary-day-details" aria-label="선택 일자 재배일지 상세">
        <div className="diary-day-heading">
          <span>선택 일자</span>
          <h2>{selectedDate || '—'}</h2>
          <p>
            {dayDiaries.length
              ? `재배일지 ${dayDiaries.length}건 · 작업 ${sum(dayDiaries, 'taskCount')}건 (미완료 ${sum(dayDiaries, 'incompleteTaskCount')}건)`
              : '등록된 재배일지가 없습니다.'}
          </p>
        </div>
        <div className="diary-day-tasks">
          {dayDiaries.length === 0 ? (
            <div className="diary-day-empty">
              <strong>등록된 일지가 없습니다</strong>
              <p>{selectedDate}에 작성된 재배일지가 없습니다.</p>
            </div>
          ) : (
            dayDiaries.map(diary => (
              <article key={diary.diaryId} className="diary-work-card">
                <div className="diary-work-top">
                  <time>{diary.workedAt.slice(0, 10)}</time>
                  <Badge tone={tone(diary)}>
                    {diary.incompleteTaskCount > 0
                      ? `미완료 ${diary.incompleteTaskCount} / 전체 ${diary.taskCount}`
                      : `완료 ${diary.taskCount}건`}
                  </Badge>
                </div>
                <h3>{diary.planName}</h3>
                <p className="diary-work-meta">
                  <strong>{diary.greenhouseName}</strong> · {diary.cropName} ({diary.varietyName})
                </p>
                <p className="diary-work-cycle">생육단계: {diary.growthStage || '-'}</p>
                <div className="diary-work-actions" style={{ marginTop: 10 }}>
                  <Link className="linkbtn" to={`/cultivation-diaries/${diary.diaryId}`}>
                    상세 보기 →
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
