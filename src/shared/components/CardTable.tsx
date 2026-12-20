import type { ReactNode } from 'react';

export interface Column<T> {
  /** 머리글. 모바일 카드에서는 "머리글 : 값" 형태로 보인다. */
  header: string;
  cell: (row: T, index: number) => ReactNode;
  className?: string;
  /** 카드에서 숨길 칸 (예: 번호) */
  hideOnCard?: boolean;
}

interface CardTableProps<T> {
  caption: string;
  className?: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  /** 행이 없을 때(불러오는 중·결과 없음·오류) 보여 줄 문구 */
  emptyMessage: string;
  emptyIsError?: boolean;
}

/**
 * 목록 표. 모바일 화면에서는 CSS(mobile.css의 .is-card-table)가 각 행을 카드로 그린다.
 * 숨기지 않은 첫 칸이 카드 제목(is-title)이 된다.
 */
export function CardTable<T>({ caption, className = '', columns, rows, rowKey, emptyMessage, emptyIsError }: CardTableProps<T>) {
  const titleIndex = columns.findIndex(column => !column.hideOnCard);
  const cellClass = (column: Column<T>, index: number) =>
    [column.className, column.hideOnCard && 'is-hidden', index === titleIndex && 'is-title'].filter(Boolean).join(' ') || undefined;

  return (
    <table className={`data-table is-card-table ${className}`.trim()}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {columns.map(column => (
            <th key={column.header} scope="col" className={column.className}>
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td className="empty is-full" colSpan={columns.length} role={emptyIsError ? 'alert' : undefined}>
              {emptyMessage}
            </td>
          </tr>
        ) : (
          rows.map((row, rowIndex) => (
            <tr key={rowKey(row)}>
              {columns.map((column, index) => (
                <td key={column.header} className={cellClass(column, index)} data-label={column.header}>
                  {column.cell(row, rowIndex)}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}
