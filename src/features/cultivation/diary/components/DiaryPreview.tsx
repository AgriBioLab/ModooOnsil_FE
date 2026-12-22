import { useEffect, useRef, useState } from 'react';
import { fetchDiary } from '../api';
import { sortByTime, toTask } from '../tasks';

/** 목록 카드에 첫 작업 미리보기를 보여 준다. 카드가 화면에 보일 때 그 일지를 불러온다. */
export function DiaryPreview({ diaryId }: { diaryId: number }) {
  const element = useRef<HTMLParagraphElement>(null);
  const [text, setText] = useState('');

  useEffect(() => {
    const card = element.current?.closest('.diary-card');
    if (!card) return;
    let active = true;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      fetchDiary(diaryId)
        .then(({ tasks }) => {
          const first = sortByTime(tasks.map(task => toTask(task)))[0];
          if (active && first) setText([first.name, first.content.trim().replace(/\s+/g, ' ')].filter(Boolean).join(' · '));
        })
        .catch(() => {
          // 미리보기는 없어도 목록은 쓸 수 있다.
        });
    });
    observer.observe(card);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [diaryId]);

  return (
    <p ref={element} className="diary-card-preview" hidden={!text}>
      {text}
    </p>
  );
}
