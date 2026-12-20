import { Icon } from '../../../../shared/components/Icon';
import { TASK_CONTENT_LIMIT, TASK_TYPES, type Task } from '../types';
import { TaskPhotoEditor } from './TaskPhotoEditor';

interface Props {
  task: Task;
  totalPhotos: number;
  onChange: (changes: Partial<Task>) => void;
  /** 작업시간 입력을 마치면 시간순으로 다시 정렬한다. */
  onTimeCommit: () => void;
  onRemove: () => void;
  onSaveAsTemplate: () => void;
}

/** 등록·수정 화면의 작업 카드 한 장 */
export function TaskCard({ task, totalPhotos, onChange, onTimeCommit, onRemove, onSaveAsTemplate }: Props) {
  const title = task.name.trim() || '새 작업';
  const types = task.type && !TASK_TYPES.includes(task.type) ? [...TASK_TYPES, task.type] : TASK_TYPES;

  return (
    <article className="task-card" data-taskid={task.key}>
      <div className="task-detail">
        <div className="field wide">
          <div className="diary-task-name-head">
            <label htmlFor={`${task.key}-name`}>작업명 *</label>
            <button className="trash" type="button" aria-label={`${title} 삭제`} title="작업 삭제" onClick={onRemove}>
              <Icon name="trash" />
            </button>
          </div>
          <input
            id={`${task.key}-name`}
            className="ctrl compact-input t-name"
            maxLength={100}
            placeholder="작업명"
            value={task.name}
            onChange={event => onChange({ name: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor={`${task.key}-type`}>작업유형 *</label>
          <select
            id={`${task.key}-type`}
            className="ctrl t-type"
            value={task.type}
            onChange={event => onChange({ type: event.target.value })}
          >
            {types.map(type => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${task.key}-time`}>작업시간 *</label>
          <input
            id={`${task.key}-time`}
            className="ctrl t-time"
            type="time"
            value={task.time}
            onChange={event => onChange({ time: event.target.value })}
            onBlur={onTimeCommit}
          />
        </div>
        <div className="field">
          <label htmlFor={`${task.key}-status`}>작업상태 *</label>
          <select
            id={`${task.key}-status`}
            className="ctrl t-status"
            value={task.status}
            onChange={event => onChange({ status: event.target.value as Task['status'] })}
          >
            <option value="">선택</option>
            <option value="완료">완료</option>
            <option value="미완료">미완료</option>
          </select>
        </div>
        <div className="field wide">
          <label htmlFor={`${task.key}-content`}>작업내용</label>
          <textarea
            id={`${task.key}-content`}
            className="ctrl t-content"
            rows={2}
            maxLength={TASK_CONTENT_LIMIT}
            placeholder="작업 내용을 입력하세요"
            value={task.content}
            onChange={event => onChange({ content: event.target.value })}
          />
          <span className="diary-content-count">
            {task.content.length} / {TASK_CONTENT_LIMIT}자
          </span>
        </div>
        <div className="field wide diary-template-save-row">
          <button className="btn diary-template-save" type="button" onClick={onSaveAsTemplate}>
            템플릿에 등록
          </button>
        </div>
        <TaskPhotoEditor photos={task.photos} totalPhotos={totalPhotos} taskName={task.name} onChange={photos => onChange({ photos })} />
      </div>
    </article>
  );
}
