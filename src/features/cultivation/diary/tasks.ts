import type { DiaryDetail, DiaryTaskInput, DiaryTaskResponse, Task, TaskTemplate, TemplateDraft } from './types';
import type { TaskTemplateInput, TaskTemplateResponse } from '../template/types';

const DEFAULT_TIME = '09:00';

/** BE 작업 → 화면 작업 */
export function toTask(task: DiaryTaskResponse): Task {
  return {
    key: String(task.taskId),
    name: task.taskName,
    type: task.taskType,
    time: String(task.taskTime || '').slice(11, 16),
    status: task.taskStatus,
    content: task.taskContent || '',
    photos: [],
  };
}

/** 새 작업 (기본: 관수 · 09:00 · 미완료) */
export function newTask(overrides: Partial<Task> = {}): Task {
  return {
    key: `NEW-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    type: '관수',
    time: DEFAULT_TIME,
    status: '미완료',
    content: '',
    photos: [],
    ...overrides,
  };
}

export const isNewTask = (task: Task) => task.key.startsWith('NEW-');

/** 작업시간 오름차순 (시간이 없으면 09:00으로 본다) */
export function sortByTime(tasks: Task[]) {
  return [...tasks].sort((a, b) => (a.time || DEFAULT_TIME).localeCompare(b.time || DEFAULT_TIME) || a.key.localeCompare(b.key));
}

/** 마지막 작업 30분 뒤 시각. 자정을 넘거나 작업이 없으면 null */
export function nextTaskTime(tasks: Task[]) {
  const last = sortByTime(tasks).at(-1);
  if (!last) return null;
  const [hours, minutes] = (last.time || DEFAULT_TIME).split(':').map(Number);
  const next = hours * 60 + minutes + 30;
  if (next >= 24 * 60) return null;
  return `${String(Math.floor(next / 60)).padStart(2, '0')}:${String(next % 60).padStart(2, '0')}`;
}

/** 화면 작업 → 등록·수정 요청 값 */
export function toTaskInput(task: Task, workDate: string): DiaryTaskInput {
  return {
    taskId: isNewTask(task) ? null : Number(task.key),
    taskName: task.name,
    taskType: task.type,
    taskTime: `${workDate}T${task.time}:00`,
    taskStatus: task.status,
    taskContent: task.content,
  };
}

/** BE 작업 템플릿 → 화면 템플릿 */
export function toTemplate(template: TaskTemplateResponse): TaskTemplate {
  return {
    id: template.templateId,
    label: template.templateName,
    name: template.taskName ?? '',
    type: template.taskType ?? '',
    content: template.taskContent ?? '',
  };
}

/** 화면 템플릿 → 등록·수정 요청 값 */
export function toTemplateInput(draft: TemplateDraft): TaskTemplateInput {
  return { templateName: draft.label, taskName: draft.name, taskType: draft.type, taskContent: draft.content };
}

/** 생육단계 변경 사유를 한 줄 글로 (객체면 값들을 ' / '로 잇는다) */
export function reasonText(reason: DiaryDetail['stageChangeReason']) {
  if (typeof reason === 'string') return reason.trim();
  if (reason && typeof reason === 'object') {
    return Object.values(reason)
      .filter(Boolean)
      .map(value => String(value).trim())
      .join(' / ');
  }
  return '';
}

/** 전체 사진 수 */
export const photoCount = (tasks: Task[]) => tasks.reduce((sum, task) => sum + task.photos.length, 0);
