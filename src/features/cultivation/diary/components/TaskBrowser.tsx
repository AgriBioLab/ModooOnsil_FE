import { useState } from 'react';
import { sortByTime } from '../tasks';
import type { Task } from '../types';
import { PhotoGallery } from './PhotoGallery';

function DiaryTaskView({ task }: { task: Task }) {
  const [photoIndex, setPhotoIndex] = useState(0);

  return (
    <article className="diary-task-view">
      <div className="diary-task-copy">
        <h3>{task.name}</h3>
        <p>{task.time} · {task.type} · {task.status}</p>
        <p className="diary-task-text">{task.content || '—'}</p>
      </div>
      <PhotoGallery photos={task.photos.map(photo => photo.url)} index={photoIndex} onIndexChange={setPhotoIndex} taskName={task.name} />
    </article>
  );
}

/** 일지에 저장된 작업을 시간순으로 한 페이지에 펼쳐 보여 준다. */
export function TaskBrowser({ tasks }: { tasks: Task[] }) {
  if (!tasks.length) return <p className="empty">등록된 작업내용이 없습니다.</p>;

  return (
    <div className="diary-task-stack">
      {sortByTime(tasks).map(task => <DiaryTaskView key={task.key} task={task} />)}
    </div>
  );
}
