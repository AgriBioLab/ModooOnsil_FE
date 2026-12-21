import { useRef, useState } from 'react';
import { sortByTime } from '../tasks';
import type { Task } from '../types';
import { PhotoGallery } from './PhotoGallery';

/** 일지 상세의 작업 보기. 작업이 여러 건이면 위에서 골라 한 건씩 본다. */
export function TaskBrowser({ tasks }: { tasks: Task[] }) {
  const [selected, setSelected] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const switcher = useRef<HTMLDetailsElement>(null);

  if (!tasks.length) return <p className="empty">등록된 작업내용이 없습니다.</p>;

  const ordered = sortByTime(tasks);
  const task = ordered[selected] ?? ordered[0];

  function select(index: number) {
    setSelected(index);
    setPhotoIndex(0);
    if (switcher.current) switcher.current.open = false;
    switcher.current?.querySelector('summary')?.focus();
  }

  return (
    <>
      <details className="diary-task-switch" ref={switcher} hidden={ordered.length === 1}>
        <summary>
          작업 {selected + 1}/{ordered.length} · {task.name}
        </summary>
        <div className="diary-task-picker" role="group" aria-label="작업 선택">
          {ordered.map((item, index) => (
            <button
              key={item.key}
              type="button"
              aria-controls="selectedDiaryTask"
              aria-pressed={index === selected}
              onClick={() => select(index)}
            >
              <strong>{item.name}</strong>
              <span>
                {item.time} · {item.type}
              </span>
            </button>
          ))}
        </div>
      </details>
      <article className="diary-task-view" id="selectedDiaryTask">
        <div className="diary-task-copy">
          <h3>{task.name}</h3>
          <p>
            {task.time} · {task.type} · {task.status}
          </p>
          <p className="diary-task-text">{task.content || '—'}</p>
        </div>
        <PhotoGallery photos={task.photos.map(photo => photo.url)} index={photoIndex} onIndexChange={setPhotoIndex} taskName={task.name} />
      </article>
    </>
  );
}
