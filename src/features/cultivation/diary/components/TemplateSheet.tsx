import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useConfirm } from '../../../../shared/components/confirm';
import { useToast } from '../../../../shared/components/toast';
import { ApiError } from '../../../../shared/api/client';
import { useRequestOrder } from '../../../../shared/utils/useRequestOrder';
import {
  checkTemplateNameAvailable,
  createTaskTemplate,
  deleteTaskTemplate,
  fetchTaskTemplate,
  fetchTaskTemplates,
  updateTaskTemplate,
} from '../../template/api';
import { toTemplate, toTemplateInput } from '../tasks';
import { TASK_CONTENT_LIMIT, TASK_TYPES, type TaskTemplate, type TemplateDraft } from '../types';

/** 시트를 여는 방법: 목록으로 열기 / 작업 카드의 "템플릿에 등록"으로 바로 등록 폼 열기 */
export type TemplateSheetRequest = { view: 'list' } | { view: 'form'; initial: Partial<TemplateDraft> };

type View =
  | { view: 'list' }
  | { view: 'details'; item: TaskTemplate }
  /** editing이 있으면 수정, 없으면 등록 */
  | { view: 'form'; editing?: TaskTemplate; fromTask: boolean };

/** 서버에서 받은 목록과 그때의 검색어 */
interface LoadedList {
  search: string;
  items: TaskTemplate[];
}

interface Props {
  /** 열 때의 첫 화면. 시트는 열 때 그려지고(마운트) 닫으면 사라진다. */
  request: TemplateSheetRequest;
  onClose: () => void;
  onApply: (template: TaskTemplate) => void;
}

const EMPTY: TemplateDraft = { label: '', name: '', type: '', content: '' };
const NAME_TAKEN = '이미 존재하는 템플릿 이름입니다.';

/** 작업 템플릿 시트: 목록·검색 → 상세 → 등록·수정 */
export function TemplateSheet({ request, onClose, onApply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const confirm = useConfirm();
  const notify = useToast();
  const listOrder = useRequestOrder();
  const nameOrder = useRequestOrder();
  /** 화면을 바꿀 때마다 올린다. 늦게 온 상세 응답이 그 사이 바뀐 화면을 덮지 않게 한다. */
  const viewOrder = useRequestOrder();
  const firstDraft = request.view === 'form' ? { ...EMPTY, ...request.initial } : EMPTY;
  const [view, setViewState] = useState<View>(request.view === 'form' ? { view: 'form', fromTask: true } : { view: 'list' });
  const [list, setList] = useState<LoadedList>();
  const [listError, setListError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [draft, setDraft] = useState(firstDraft);
  const [formError, setFormError] = useState('');
  /** 이름 중복 안내. 이름을 고칠 때만 지운다. */
  const [nameError, setNameError] = useState('');
  const [busy, setBusy] = useState(false);
  const original = useRef(firstDraft);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    if (request.view === 'list') loadList('');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 시트를 열 때 한 번만 불러온다.
  }, []);

  function setView(next: View) {
    viewOrder.next();
    setViewState(next);
  }

  function loadList(search: string) {
    const ticket = listOrder.next();
    return fetchTaskTemplates(search)
      .then(items => {
        if (!listOrder.isLatest(ticket)) return;
        setList({ search, items: items.map(toTemplate) });
        setListError('');
      })
      .catch((failure: Error) => {
        if (listOrder.isLatest(ticket)) setListError(failure.message);
      });
  }

  /** 등록·수정·삭제한 뒤 보던 검색 결과를 다시 불러온다. */
  async function backToList() {
    await loadList(list?.search ?? '');
    setView({ view: 'list' });
  }

  async function openDetails(id: number) {
    const ticket = viewOrder.next();
    try {
      const item = toTemplate(await fetchTaskTemplate(id));
      if (viewOrder.isLatest(ticket)) setViewState({ view: 'details', item });
    } catch (failure) {
      if (!viewOrder.isLatest(ticket)) return;
      notify((failure as Error).message);
      loadList(list?.search ?? '');
    }
  }

  function openForm(editing?: TaskTemplate) {
    const values = editing ? { label: editing.label, name: editing.name, type: editing.type, content: editing.content } : EMPTY;
    original.current = values;
    nameOrder.next();
    setDraft(values);
    setFormError('');
    setNameError('');
    setView({ view: 'form', editing, fromTask: false });
  }

  const hasEdits = () => view.view === 'form' && JSON.stringify(draft) !== JSON.stringify(original.current);
  const confirmDiscard = () => confirm({ title: '작성 내용 버리기', message: '작성 내용을 버릴까요?', action: '버리기' });

  async function close() {
    // 저장·삭제 중에 닫으면 늦게 끝난 저장이 새로 연 시트까지 닫을 수 있다.
    if (busy) return;
    if (!hasEdits() || (await confirmDiscard())) onClose();
  }

  async function cancelForm() {
    if (view.view !== 'form') return;
    if (hasEdits() && !(await confirmDiscard())) return;
    if (view.fromTask) onClose();
    else if (view.editing) setView({ view: 'details', item: view.editing });
    else setView({ view: 'list' });
  }

  /** 이름 칸을 벗어나면 중복을 미리 알려 준다. 확인에 실패해도 저장할 때 서버가 다시 확인한다. */
  async function checkName() {
    const label = draft.label.trim();
    if (view.view !== 'form' || !label) return;
    const ticket = nameOrder.next();
    const available = await checkTemplateNameAvailable(label, view.editing?.id).catch(() => true);
    if (!available && nameOrder.isLatest(ticket)) setNameError(NAME_TAKEN);
  }

  async function saveForm(event: FormEvent) {
    event.preventDefault();
    if (view.view !== 'form' || busy) return;
    const item = { ...draft, label: draft.label.trim(), name: draft.name.trim() };
    if (!item.label || !item.name || !item.type) return setFormError('필수 항목을 입력해 주세요.');
    if (item.content.length > TASK_CONTENT_LIMIT) return setFormError(`작업내용은 최대 ${TASK_CONTENT_LIMIT}자까지 입력할 수 있습니다.`);
    nameOrder.next();
    setBusy(true);
    try {
      if (view.editing) await updateTaskTemplate(view.editing.id, toTemplateInput(item));
      else await createTaskTemplate(toTemplateInput(item));
      notify(view.editing ? '템플릿을 수정했습니다.' : '템플릿을 저장했습니다.');
      if (view.fromTask) onClose();
      else await backToList();
    } catch (failure) {
      setFormError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: TaskTemplate) {
    const ok = await confirm({
      title: '템플릿 삭제',
      message: `${item.label} 템플릿을 삭제할까요?`,
      action: '삭제',
      hint: '이미 추가한 작업 카드에는 영향이 없습니다.',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteTaskTemplate(item.id);
      notify('템플릿을 삭제했습니다.');
      await backToList();
    } catch (failure) {
      notify((failure as Error).message);
      // 이미 지워진 템플릿이면 상세에 남지 말고 목록을 다시 불러온다.
      if (failure instanceof ApiError && failure.status === 404) await backToList();
    } finally {
      setBusy(false);
    }
  }

  const title =
    view.view === 'list' ? '작업 템플릿' : view.view === 'details' ? '템플릿 상세' : view.editing ? '템플릿 수정' : '템플릿 등록';

  return (
    <dialog
      ref={dialog}
      className="diary-template-panel panel"
      aria-labelledby="diaryTemplateTitle"
      onCancel={event => {
        event.preventDefault();
        close();
      }}
    >
      <div className="diary-template-header">
        <h2 id="diaryTemplateTitle">{title}</h2>
        <div className="diary-template-header-actions">
          {view.view === 'list' && (
            <button className="btn main diary-template-add" type="button" onClick={() => openForm()}>
              템플릿 등록
            </button>
          )}
          <button className="btn btn-touch diary-template-close" type="button" autoFocus onClick={close}>
            닫기
          </button>
        </div>
      </div>
      <div className="diary-template-body">
        {view.view === 'list' && (
          <TemplateList
            list={list}
            error={listError}
            keyword={keyword}
            onKeywordChange={value => {
              setKeyword(value);
              if (!value) loadList('');
            }}
            onSearch={() => loadList(keyword.trim())}
            onDetails={openDetails}
            onCreate={() => openForm()}
            onApply={onApply}
          />
        )}
        {view.view === 'details' && (
          <>
            <div className="diary-template-details">
              <h3>{view.item.label}</h3>
              <dl>
                <div>
                  <dt>작업명</dt>
                  <dd>{view.item.name || '—'}</dd>
                </div>
                <div>
                  <dt>작업유형</dt>
                  <dd>{view.item.type || '—'}</dd>
                </div>
              </dl>
              <h4>작업내용</h4>
              <p className="diary-template-content">{view.item.content || '—'}</p>
            </div>
            <div className="diary-template-detail-actions">
              <button className="btn btn-touch" type="button" onClick={() => setView({ view: 'list' })}>
                목록
              </button>
              <button className="btn btn-touch" type="button" disabled={busy} onClick={() => openForm(view.item)}>
                수정
              </button>
              <button className="btn btn-touch diary-template-delete" type="button" disabled={busy} onClick={() => remove(view.item)}>
                삭제
              </button>
              <button className="btn btn-touch main" type="button" disabled={busy} onClick={() => onApply(view.item)}>
                선택
              </button>
            </div>
          </>
        )}
        {view.view === 'form' && (
          <form className="diary-template-form" onSubmit={saveForm} onInput={() => setFormError('')}>
            <label>
              템플릿 이름 *
              <input
                className="ctrl"
                maxLength={100}
                required
                value={draft.label}
                onChange={event => {
                  nameOrder.next();
                  setNameError('');
                  setDraft({ ...draft, label: event.target.value });
                }}
                onBlur={checkName}
              />
            </label>
            <label>
              작업명 *
              <input
                className="ctrl"
                maxLength={100}
                required
                value={draft.name}
                onChange={event => setDraft({ ...draft, name: event.target.value })}
              />
            </label>
            <label>
              작업유형 *
              <select className="ctrl" required value={draft.type} onChange={event => setDraft({ ...draft, type: event.target.value })}>
                <option value="">선택</option>
                {(draft.type && !TASK_TYPES.includes(draft.type) ? [...TASK_TYPES, draft.type] : TASK_TYPES).map(type => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label>
              작업내용
              <textarea
                className="ctrl"
                rows={5}
                maxLength={TASK_CONTENT_LIMIT}
                value={draft.content}
                onChange={event => setDraft({ ...draft, content: event.target.value })}
              />
            </label>
            <span className="diary-content-count">
              {draft.content.length} / {TASK_CONTENT_LIMIT}자
            </span>
            <p className="diary-template-hint">불러온 작업의 시간과 상태는 직접 입력합니다.</p>
            <p className="diary-template-error" role="alert">
              {formError || nameError}
            </p>
            <div className="diary-template-tools">
              <button className="btn" type="button" disabled={busy} onClick={cancelForm}>
                취소
              </button>
              <button className="btn main" type="submit" disabled={busy}>
                저장
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}

interface TemplateListProps {
  /** 아직 불러오는 중이면 undefined */
  list: LoadedList | undefined;
  error: string;
  keyword: string;
  onKeywordChange: (keyword: string) => void;
  onSearch: () => void;
  onDetails: (id: number) => void;
  onCreate: () => void;
  onApply: (template: TaskTemplate) => void;
}

/** 템플릿 목록과 검색 (최근 수정·등록한 템플릿이 위) */
function TemplateList({ list, error, keyword, onKeywordChange, onSearch, onDetails, onCreate, onApply }: TemplateListProps) {
  return (
    <>
      <form
        className="diary-template-search"
        role="search"
        aria-label="작업 템플릿 검색"
        onSubmit={event => {
          event.preventDefault();
          onSearch();
        }}
      >
        <input
          className="ctrl"
          type="search"
          aria-label="템플릿명, 작업명, 작업유형, 작업내용 검색"
          placeholder="템플릿명, 작업명, 유형, 작업내용"
          value={keyword}
          onChange={event => onKeywordChange(event.target.value)}
        />
        <button className="btn" type="submit">
          검색
        </button>
      </form>
      <div className="diary-template-results">
        {error ? (
          <div className="diary-template-empty">
            <p role="alert">{error}</p>
            <button className="btn" type="button" onClick={onSearch}>
              다시 시도
            </button>
          </div>
        ) : (
          <>
            <p className="diary-template-total" role="status">
              {!list ? '템플릿을 불러오는 중입니다.' : list.search ? `검색 결과 ${list.items.length}개` : `템플릿 ${list.items.length}개`}
            </p>
            {list?.items.length === 0 && (
              <div className="diary-template-empty">
                {list.search ? (
                  <p>검색 결과가 없습니다.</p>
                ) : (
                  <>
                    <p>저장된 템플릿이 없습니다.</p>
                    <button className="btn main" type="button" onClick={onCreate}>
                      템플릿 등록
                    </button>
                  </>
                )}
              </div>
            )}
            {list && list.items.length > 0 && (
              <ol className="diary-template-list">
                {list.items.map((item, position) => {
                  const preview = Array.from(item.content.trim());
                  return (
                    <li key={item.id}>
                      <span className="diary-template-number" aria-hidden="true">
                        {position + 1}
                      </span>
                      <button
                        className="diary-template-item"
                        type="button"
                        aria-label={`${item.label} 상세 보기`}
                        onClick={() => onDetails(item.id)}
                      >
                        <strong>{item.label}</strong>
                        <span>{item.type}</span>
                        <small>
                          {preview.slice(0, 22).join('')}
                          {preview.length > 22 ? '…' : ''}
                        </small>
                      </button>
                      <button className="btn main" type="button" aria-label={`${item.label} 선택`} onClick={() => onApply(item)}>
                        선택
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </>
        )}
      </div>
    </>
  );
}
