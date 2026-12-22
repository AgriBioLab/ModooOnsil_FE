import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { SingleDatePicker } from '../../../../shared/components/DatePicker';
import { useToast } from '../../../../shared/components/toast';
import { Page } from '../../../../shared/layouts/Page';
import { todayIso } from '../../../../shared/utils/date';
import { useRequestOrder } from '../../../../shared/utils/useRequestOrder';
import { createDiary, deleteTaskImage, fetchDiaryPlans, fetchStageOptions, updateDiaryTasks, uploadTaskImages } from '../api';
import { AiDraftSheet } from '../components/AiDraftSheet';
import { DiarySummary } from '../components/DiarySummary';
import { TaskCard } from '../components/TaskCard';
import { TemplateSheet, type TemplateSheetRequest } from '../components/TemplateSheet';
import { draftToTask, isNewTask, newTask, nextTaskTime, photoCount, reasonText, revokePreviews, sortByTime, toTaskInput } from '../tasks';
import {
  DIARY_PHOTO_LIMIT,
  TASK_CONTENT_LIMIT,
  type DiaryPlan,
  type StageOptions,
  type Task,
  type TaskDraft,
  type TaskTemplate,
} from '../types';
import { useDiary } from '../useDiary';

/**
 * 재배일지 등록(/cultivation-diaries/new) · 수정(/cultivation-diaries/:id/edit).
 * 등록: 작기 · 작업일 · 생육단계 · 작업 목록을 입력한다.
 * 수정: 작업 목록만 바꿀 수 있다 (작기·작업일·생육단계는 고정).
 */
export function DiaryFormPage() {
  const { diaryId } = useParams();
  const isEdit = Boolean(diaryId);
  const navigate = useNavigate();
  const notify = useToast();
  const stageOrder = useRequestOrder();
  const { diary, error: diaryError } = useDiary(diaryId);

  const [plans, setPlans] = useState<DiaryPlan[]>();
  const [loadError, setLoadError] = useState('');
  const [planId, setPlanId] = useState('');
  const [workDate, setWorkDate] = useState(todayIso());
  const [stageOptions, setStageOptions] = useState<StageOptions | null>(null);
  const [stage, setStage] = useState('');
  const [reason, setReason] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [templateSheet, setTemplateSheet] = useState<TemplateSheetRequest | null>(null);
  const [aiOpen, setAiOpen] = useState(false);

  // 등록: 일지를 쓸 수 있는 작기를 불러와 첫 작기를 고른다.
  useEffect(() => {
    if (isEdit) return;
    fetchDiaryPlans()
      .then(items => {
        setPlans(items);
        if (items[0]) setPlanId(String(items[0].planId));
      })
      .catch((failure: Error) => setLoadError(failure.message));
  }, [isEdit]);

  // 수정: 불러온 일지 값으로 채운다.
  useEffect(() => {
    if (!diary) return;
    /* eslint-disable react-hooks/set-state-in-effect -- 서버에서 받은 값으로 입력칸을 한 번 채운다. */
    setPlanId(String(diary.planId));
    setWorkDate(diary.workDate);
    setTasks(diary.tasks);
    setStageOptions({ currentStage: diary.growthStage ?? '', nextStage: null });
    setStage(diary.growthStage ?? '');
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [diary]);

  const plan = isEdit ? diary : plans?.find(item => String(item.planId) === planId);
  const minDate = isEdit ? workDate : (plan as DiaryPlan | undefined)?.actualStartDate?.slice(0, 10);

  // 등록: 작기·작업일이 바뀌면 고를 수 있는 생육단계와 같은 날 일지가 있는지 다시 확인한다.
  useEffect(() => {
    if (isEdit || !planId) return;
    const ticket = stageOrder.next();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 새 선택지를 받기 전까지 이전 선택지를 비운다.
    setStageOptions(null);
    fetchStageOptions(Number(planId), workDate)
      .then(options => {
        if (!stageOrder.isLatest(ticket)) return;
        setStageOptions(options);
        setStage(current => ([options.currentStage, options.nextStage].includes(current) ? current : options.currentStage));
        setFormError('');
      })
      .catch((failure: Error) => stageOrder.isLatest(ticket) && setFormError(failure.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, planId, workDate]);

  function changePlan(id: string) {
    setPlanId(id);
    // 작업일이 새 작기의 시작일보다 이르면 시작일로 맞춘다.
    const start = plans?.find(item => String(item.planId) === id)?.actualStartDate?.slice(0, 10) ?? '';
    if (workDate < start) setWorkDate(start);
  }

  const updateTask = (key: string, changes: Partial<Task>) =>
    setTasks(current => current.map(task => (task.key === key ? { ...task, ...changes } : task)));

  function removeTask(task: Task) {
    revokePreviews(task.photos);
    setTasks(current => current.filter(item => item.key !== task.key));
  }

  /** 새 작업 카드를 추가하고 그 카드의 입력칸으로 이동한다. */
  function addTask(task: Task, focus: 'name' | 'time') {
    setTasks(current => sortByTime([...current, task]));
    requestAnimationFrame(() => {
      const input = document.getElementById(`${task.key}-${focus}`);
      input?.scrollIntoView({ block: 'nearest' });
      input?.focus();
    });
  }

  function applyTemplate(template: TaskTemplate) {
    // 유형이 없는 템플릿은 작업 카드 기본값(관수)을 그대로 둔다. 빈 값이면 선택지에 없어 화면과 값이 어긋난다.
    const type = template.type ? { type: template.type } : {};
    addTask(newTask({ name: template.name, ...type, content: template.content, time: '', status: '' }), 'time');
    setTemplateSheet(null);
    notify('템플릿을 불러왔습니다.');
  }

  function addDrafts(drafts: TaskDraft[]) {
    setTasks(current => sortByTime([...current, ...drafts.map(draftToTask)]));
    setFormError('');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving || !stageOptions) return;
    if (tasks.some(task => !task.name.trim() || !task.time || !task.status)) {
      setFormError('모든 작업의 작업명·작업시간·작업상태를 입력해 주세요.');
      return;
    }
    if (tasks.some(task => task.content.length > TASK_CONTENT_LIMIT)) {
      setFormError(`작업내용은 최대 ${TASK_CONTENT_LIMIT}자까지 입력할 수 있습니다.`);
      return;
    }
    const inputs = tasks.map(task => toTaskInput(task, workDate));
    setSaving(true);
    let savedId: string;
    let taskIds: number[];
    try {
      if (isEdit && diaryId) {
        savedId = diaryId;
        ({ taskIds } = await updateDiaryTasks(diaryId, inputs));
      } else {
        const result = await createDiary({
          planId: Number(planId),
          workedDate: workDate,
          growthStage: stage,
          stageChangeReason: reason.trim(),
          tasks: inputs,
        });
        savedId = String(result.diaryId);
        taskIds = result.taskIds;
      }
    } catch (failure) {
      setFormError((failure as Error).message);
      setSaving(false);
      return;
    }

    // 일지는 저장됐다. 사진이 실패해도 일지는 그대로 두고 상세 화면에서 안내한다.
    const photosSaved = await savePhotos(savedId, taskIds);
    tasks.forEach(task => revokePreviews(task.photos));
    navigate(`/cultivation-diaries/${savedId}`);
    if (!photosSaved) notify('재배일지작업은 저장했지만 사진 일부를 저장하지 못했습니다.');
    else notify(isEdit ? '재배일지작업을 수정했습니다.' : '재배일지작업을 등록했습니다.');
  }

  /**
   * 일지를 저장한 뒤 사진을 반영한다. 모두 성공하면 true.
   * 1) 지운 서버 사진을 먼저 지워 10장 한도에 자리를 만든다.
   * 2) 작업마다 새로 고른 사진을 올린다. taskIds는 보낸 작업 순서와 같아서 tasks[i]의 ID는 taskIds[i]다.
   */
  async function savePhotos(savedId: string, taskIds: number[]) {
    const removedImageIds = removedServerPhotos();
    const uploads = tasks
      .map((task, index) => ({ taskId: taskIds[index], files: task.photos.flatMap(photo => (photo.file ? [photo.file] : [])) }))
      .filter(upload => upload.taskId !== undefined && upload.files.length > 0);

    let allSaved = true;
    for (const imageId of removedImageIds) {
      await deleteTaskImage(savedId, imageId).catch(() => (allSaved = false));
    }
    for (const upload of uploads) {
      await uploadTaskImages(savedId, upload.taskId, upload.files).catch(() => (allSaved = false));
    }
    return allSaved;
  }

  /**
   * 수정 화면에서 지운 서버 사진의 ID.
   * 작업째 지운 경우는 작업 수정(PUT) 때 BE가 사진도 함께 지우므로 남아 있는 작업의 사진만 고른다.
   */
  function removedServerPhotos() {
    if (!diary) return [];
    return tasks
      .filter(task => !isNewTask(task))
      .flatMap(task => {
        const kept = new Set(task.photos.map(photo => photo.imageId));
        const original = diary.tasks.find(item => item.key === task.key)?.photos ?? [];
        return original.flatMap(photo => (photo.imageId !== undefined && !kept.has(photo.imageId) ? [photo.imageId] : []));
      });
  }

  const error =
    diaryError ||
    loadError ||
    (plans && plans.length === 0 ? '일지를 등록할 수 있는 작기가 없습니다. 작기계획에서 진행 상태와 실제 시작일을 확인해 주세요.' : '');
  const stageChanged = Boolean(stageOptions?.nextStage) && stage !== stageOptions?.currentStage;
  const confirmedReason = isEdit && diary ? reasonText(diary.stageChangeReason) : '';
  const totalPhotos = photoCount(tasks);

  return (
    <Page crumb={`재배일지작업 / ${isEdit ? '수정' : '등록'}`}>
      <div className="pagehead">
        <div>
          <h1>{isEdit ? '재배일지작업 수정' : '재배일지작업 등록'}</h1>
          {error && <p id="formLoadErrorMsg">{error}</p>}
        </div>
        {error && plans?.length === 0 && (
          <Link className="btn main" id="goPlans" to="/cultivation-plans">
            작기계획 확인하기
          </Link>
        )}
        {error && (
          <Link className="backlink" id="returnList" to="/cultivation-diaries">
            ← 재배일지작업 목록으로
          </Link>
        )}
      </div>
      {!error && (
        <form className="editor-shell" id="diaryForm" noValidate onSubmit={handleSubmit}>
          <section className="panel editor-summary" aria-label="재배일지작업 기본정보">
            <DiarySummary {...plan} workDate={workDate} stage={stage} stageLabel="현재 생육단계" />
            <div className="summary-detail" id="baseFields">
              <div className="field">
                <label htmlFor="cycleId">
                  작기계획명 <span className="required">*</span>
                </label>
                <select className="ctrl" id="cycleId" disabled={isEdit} value={planId} onChange={event => changePlan(event.target.value)}>
                  {(isEdit ? (diary ? [diary] : []) : (plans ?? [])).map(item => (
                    <option key={item.planId} value={item.planId}>
                      {item.planName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="workDateTrigger">
                  실제 작업일 <span className="required">*</span>
                </label>
                <SingleDatePicker
                  id="workDate"
                  value={workDate}
                  onChange={setWorkDate}
                  min={minDate}
                  max={todayIso()}
                  disabled={isEdit}
                  clearable={false}
                />
              </div>
              <div className="stage-group" aria-label="현재 생육단계">
                <div className="field">
                  <label htmlFor="stageId">
                    현재 생육단계 <span className="required">*</span>
                  </label>
                  <select
                    className="ctrl"
                    id="stageId"
                    disabled={!stageOptions?.nextStage}
                    value={stage}
                    onChange={event => setStage(event.target.value)}
                  >
                    {[stageOptions?.currentStage, stageOptions?.nextStage]
                      .filter((option): option is string => option != null)
                      .map(option => (
                        <option key={option} value={option}>
                          {option || '-'}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              {confirmedReason && (
                <div className="reason-box">
                  <span className="reason-box-title">확정된 변경 사유</span>
                  <p className="reason-text">{confirmedReason}</p>
                </div>
              )}
              {stageChanged && (
                <div className="reason-box">
                  <label htmlFor="stageChangeReason" className="label">
                    생육단계 변경 사유 *
                  </label>
                  <textarea
                    className="ctrl textarea"
                    id="stageChangeReason"
                    rows={4}
                    maxLength={500}
                    placeholder="실제 생육단계를 변경한 근거와 관찰 내용을 입력하세요"
                    value={reason}
                    onChange={event => setReason(event.target.value)}
                  />
                </div>
              )}
              {stageOptions?.duplicate && (
                <div id="duplicateNotice" className="errorbox" role="status">
                  해당 날짜에 이미 재배일지가 등록되어 있습니다.
                </div>
              )}
              {formError && (
                <div id="formError" className="errorbox" role="alert">
                  {formError}
                </div>
              )}
            </div>
          </section>

          <section className="panel editor-workpanel">
            <div className="panel-head diary-work-header">
              <div className="diary-work-heading">
                <p className="panel-title">작업내용</p>
                <span className="counter">
                  {tasks.length}건 · 사진 {totalPhotos}/{DIARY_PHOTO_LIMIT}장
                </span>
              </div>
              <div className="diary-voice-heading">
                <button className="btn" type="button" onClick={() => setAiOpen(true)}>
                  AI로 작성
                </button>
                <button className="btn" id="openDiaryTemplates" type="button" onClick={() => setTemplateSheet({ view: 'list' })}>
                  템플릿 불러오기
                </button>
              </div>
            </div>
            <div className="task-body">
              <div className="task-tools">
                <span className="muted small">작업시간 오름차순</span>
              </div>
              <div id="taskList">
                {tasks.map(task => (
                  <TaskCard
                    key={task.key}
                    task={task}
                    totalPhotos={totalPhotos}
                    onChange={changes => updateTask(task.key, changes)}
                    onTimeCommit={() => setTasks(current => sortByTime(current))}
                    onRemove={() => removeTask(task)}
                    onSaveAsTemplate={() =>
                      setTemplateSheet({ view: 'form', initial: { name: task.name, type: task.type, content: task.content } })
                    }
                  />
                ))}
              </div>
              <button className="add-btn" type="button" onClick={() => addTask(newTask({ time: nextTaskTime(tasks) ?? '09:00' }), 'name')}>
                + 작업내용 추가
              </button>
              <div className="form-actions">
                <Link className="btn" to={isEdit ? `/cultivation-diaries/${diaryId}` : '/cultivation-diaries'}>
                  취소
                </Link>
                <button className="btn main" type="submit" disabled={saving || !stageOptions || Boolean(stageOptions.duplicate)}>
                  {isEdit ? '수정 저장' : '등록'}
                </button>
              </div>
            </div>
          </section>
        </form>
      )}
      {templateSheet && <TemplateSheet request={templateSheet} onClose={() => setTemplateSheet(null)} onApply={applyTemplate} />}
      {aiOpen && <AiDraftSheet workDate={workDate} onClose={() => setAiOpen(false)} onDrafts={addDrafts} />}
    </Page>
  );
}
