import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useConfirm } from '../../../../shared/components/confirm';
import { useToast } from '../../../../shared/components/toast';
import { TASK_CONTENT_LIMIT, TASK_TYPES, type TaskTemplate } from '../types';

/** 시트를 여는 방법: 목록으로 열기 / 작업 카드의 "템플릿에 등록"으로 바로 등록 폼 열기 */
export type TemplateSheetRequest = { view: 'list' } | { view: 'form'; initial: Partial<TaskTemplate> };

type View =
  | { view: 'list' }
  | { view: 'details'; index: number }
  | { view: 'form'; initial: Partial<TaskTemplate>; index: number; fromTask: boolean };

interface Props {
  /** 열 때의 첫 화면. 시트는 열 때 그려지고(마운트) 닫으면 사라진다. */
  request: TemplateSheetRequest;
  onClose: () => void;
  templates: TaskTemplate[];
  onTemplatesChange: (templates: TaskTemplate[]) => void;
  onApply: (template: TaskTemplate) => void;
}

const EMPTY: TaskTemplate = { label: '', name: '', type: '', content: '' };
const normalize = (value: string) => value.normalize('NFC').toLocaleLowerCase('ko-KR');

/**
 * 작업 템플릿 시트: 목록·검색 → 상세 → 등록·수정.
 * 템플릿 API가 아직 없어서 등록한 템플릿은 이 화면에만 남는다(새로고침하면 사라짐).
 */
export function TemplateSheet({ request, onClose, templates, onTemplatesChange, onApply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const confirm = useConfirm();
  const notify = useToast();
  const firstDraft = request.view === 'form' ? { ...EMPTY, ...request.initial } : EMPTY;
  const [view, setView] = useState<View>(
    request.view === 'form' ? { view: 'form', initial: request.initial, index: -1, fromTask: true } : { view: 'list' },
  );
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState(firstDraft);
  const [formError, setFormError] = useState('');
  const original = useRef(firstDraft);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  function openForm(initial: Partial<TaskTemplate>, index: number, fromTask = false) {
    const values = { ...EMPTY, ...initial };
    original.current = values;
    setDraft(values);
    setFormError('');
    setView({ view: 'form', initial, index, fromTask });
  }

  const hasEdits = () => view.view === 'form' && JSON.stringify(draft) !== JSON.stringify(original.current);
  const confirmDiscard = () => confirm({ title: '작성 내용 버리기', message: '작성 내용을 버릴까요?', action: '버리기' });

  async function close() {
    if (!hasEdits() || (await confirmDiscard())) onClose();
  }

  async function cancelForm() {
    if (view.view !== 'form') return;
    if (hasEdits() && !(await confirmDiscard())) return;
    if (view.fromTask) onClose();
    else if (view.index >= 0) setView({ view: 'details', index: view.index });
    else setView({ view: 'list' });
  }

  function saveForm(event: FormEvent) {
    event.preventDefault();
    if (view.view !== 'form') return;
    const item = { ...draft, label: draft.label.trim(), name: draft.name.trim() };
    if (!item.label || !item.name || !item.type) return setFormError('필수 항목을 입력해 주세요.');
    if (item.content.length > TASK_CONTENT_LIMIT) return setFormError(`작업내용은 최대 ${TASK_CONTENT_LIMIT}자까지 입력할 수 있습니다.`);
    if (templates.some((existing, position) => position !== view.index && existing.label === item.label)) {
      return setFormError('이미 사용 중인 템플릿 이름입니다.');
    }
    const editing = view.index >= 0;
    onTemplatesChange(editing ? templates.map((existing, position) => (position === view.index ? item : existing)) : [...templates, item]);
    if (view.fromTask) onClose();
    else setView({ view: 'list' });
    notify(editing ? '템플릿을 수정했습니다.' : '템플릿을 저장했습니다.');
  }

  async function remove(index: number) {
    const item = templates[index];
    const ok = await confirm({
      title: '템플릿 삭제',
      message: `${item.label} 템플릿을 삭제할까요?`,
      action: '삭제',
      hint: '이미 추가한 작업 카드에는 영향이 없습니다.',
    });
    if (!ok) return;
    onTemplatesChange(templates.filter((_, position) => position !== index));
    setView({ view: 'list' });
    notify('템플릿을 삭제했습니다.');
  }

  const title =
    view.view === 'list' ? '작업 템플릿' : view.view === 'details' ? '템플릿 상세' : view.index >= 0 ? '템플릿 수정' : '템플릿 등록';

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
            <button className="btn main diary-template-add" type="button" onClick={() => openForm({}, -1)}>
              템플릿 등록
            </button>
          )}
          <button className="btn diary-template-close" type="button" autoFocus onClick={close}>
            닫기
          </button>
        </div>
      </div>
      <div className="diary-template-body">
        {view.view === 'list' && (
          <TemplateList
            templates={templates}
            keyword={keyword}
            search={search}
            onKeywordChange={value => {
              setKeyword(value);
              if (!value) setSearch('');
            }}
            onSearch={() => setSearch(keyword.trim())}
            onDetails={index => setView({ view: 'details', index })}
            onCreate={() => openForm({}, -1)}
            onApply={onApply}
          />
        )}
        {view.view === 'details' && templates[view.index] && (
          <>
            <div className="diary-template-details">
              <h3>{templates[view.index].label}</h3>
              <dl>
                <div>
                  <dt>작업명</dt>
                  <dd>{templates[view.index].name}</dd>
                </div>
                <div>
                  <dt>작업유형</dt>
                  <dd>{templates[view.index].type}</dd>
                </div>
              </dl>
              <h4>작업내용</h4>
              <p className="diary-template-content">{templates[view.index].content || '—'}</p>
            </div>
            <div className="diary-template-detail-actions">
              <button className="btn" type="button" onClick={() => setView({ view: 'list' })}>
                목록
              </button>
              <button className="btn" type="button" onClick={() => openForm(templates[view.index], view.index)}>
                수정
              </button>
              <button className="btn diary-template-delete" type="button" onClick={() => remove(view.index)}>
                삭제
              </button>
              <button className="btn main" type="button" onClick={() => onApply(templates[view.index])}>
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
                onChange={event => setDraft({ ...draft, label: event.target.value })}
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
              {formError}
            </p>
            <div className="diary-template-tools">
              <button className="btn" type="button" onClick={cancelForm}>
                취소
              </button>
              <button className="btn main" type="submit">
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
  templates: TaskTemplate[];
  keyword: string;
  search: string;
  onKeywordChange: (keyword: string) => void;
  onSearch: () => void;
  onDetails: (index: number) => void;
  onCreate: () => void;
  onApply: (template: TaskTemplate) => void;
}

/** 템플릿 목록과 검색 (최근 등록한 템플릿이 위) */
function TemplateList({ templates, keyword, search, onKeywordChange, onSearch, onDetails, onCreate, onApply }: TemplateListProps) {
  const word = normalize(search);
  const matches = templates
    .map((item, index) => ({ item, index }))
    .reverse()
    .filter(({ item }) => !word || [item.label, item.name, item.type, item.content].some(value => normalize(value).includes(word)));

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
        <p className="diary-template-total" role="status">
          {word ? `검색 결과 ${matches.length}개` : `템플릿 ${templates.length}개`}
        </p>
        {matches.length === 0 ? (
          <div className="diary-template-empty">
            {word ? (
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
        ) : (
          <ol className="diary-template-list">
            {matches.map(({ item, index }, position) => {
              const preview = Array.from(item.content.trim());
              return (
                <li key={item.label}>
                  <span className="diary-template-number" aria-hidden="true">
                    {position + 1}
                  </span>
                  <button
                    className="diary-template-item"
                    type="button"
                    aria-label={`${item.label} 상세 보기`}
                    onClick={() => onDetails(index)}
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
      </div>
    </>
  );
}
