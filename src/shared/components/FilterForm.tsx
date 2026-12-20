import { useState, type FormEvent, type ReactNode } from 'react';
import { Icon } from './Icon';

interface FilterFormProps {
  id: string;
  /** 값이 들어 있는 검색 조건 수. "검색 조건 2개 적용"처럼 버튼에 보인다. */
  activeCount: number;
  onSubmit: () => void;
  children: ReactNode;
}

/** 목록 위 검색 조건. 모바일에서 목록이 먼저 보이도록 "검색 조건" 버튼 아래로 접어 둔다. */
export function FilterForm({ id, activeCount, onSubmit, children }: FilterFormProps) {
  const [open, setOpen] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setOpen(false);
    onSubmit();
  }

  return (
    <>
      <button type="button" className="filter-toggle" aria-controls={id} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="filter" />
        <span>검색 조건</span>
        {activeCount > 0 && <span className="filter-toggle-count">{activeCount}개 적용</span>}
      </button>
      <form id={id} className={`list-filter-strip${open ? '' : ' is-collapsed'}`} onSubmit={handleSubmit}>
        {children}
      </form>
    </>
  );
}
