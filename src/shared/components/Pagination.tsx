import { Fragment } from 'react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  label: string;
}

/** 쪽 번호 목록: 1 … 4 5 [6] 7 8 … 20 처럼 현재 쪽 앞뒤 2쪽과 처음·끝 쪽을 보여 준다. */
function visiblePages(page: number, totalPages: number) {
  const pages = new Set([1, totalPages]);
  const first = totalPages <= 7 ? 1 : Math.max(2, page - 2);
  const last = totalPages <= 7 ? totalPages : Math.min(totalPages - 1, page + 2);
  for (let number = first; number <= last; number++) pages.add(number);
  return [...pages].sort((a, b) => a - b);
}

export function Pagination({ page, totalPages, onChange, label }: PaginationProps) {
  if (totalPages < 1) return null;
  const pages = visiblePages(page, totalPages);

  return (
    <nav className="pagination list-foot" aria-label={label}>
      <button type="button" className="page-button" disabled={page === 1} onClick={() => onChange(page - 1)}>
        이전
      </button>
      {pages.map((number, index) => (
        <Fragment key={number}>
          {index > 0 && number > pages[index - 1] + 1 && (
            <span className="page-ellipsis" aria-hidden="true">
              …
            </span>
          )}
          <button
            type="button"
            className="page-button"
            aria-current={number === page ? 'page' : undefined}
            onClick={() => onChange(number)}
          >
            {number}
          </button>
        </Fragment>
      ))}
      <button type="button" className="page-button" disabled={page === totalPages} onClick={() => onChange(page + 1)}>
        다음
      </button>
    </nav>
  );
}
