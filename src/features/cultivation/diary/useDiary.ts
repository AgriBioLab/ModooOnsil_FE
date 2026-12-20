import { useEffect, useState } from 'react';
import { fetchDiary } from './api';
import { toTask } from './tasks';
import type { DiaryDetail, Task } from './types';

export interface LoadedDiary extends DiaryDetail {
  workDate: string;
  tasks: Task[];
}

/** 재배일지 한 건을 불러온다. id가 없으면 불러오지 않는다. */
export function useDiary(diaryId: string | undefined) {
  const [diary, setDiary] = useState<LoadedDiary>();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!diaryId) return;
    fetchDiary(diaryId)
      .then(({ diary: detail, tasks }) => setDiary({ ...detail, workDate: detail.workedAt.slice(0, 10), tasks: tasks.map(toTask) }))
      .catch((failure: Error) => setError(failure.message));
  }, [diaryId]);

  return { diary, error };
}
