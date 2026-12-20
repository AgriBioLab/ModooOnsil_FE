import { Fragment } from 'react';

interface FactsProps {
  /** [이름, 값] 목록. 값이 비어 있으면 '—' */
  items: Array<[string, string | null | undefined]>;
  className?: string;
}

/** "이름 : 값" 정보 목록 (상세 화면 공통) */
export function Facts({ items, className = 'profile-facts' }: FactsProps) {
  return (
    <dl className={className}>
      {items.map(([term, value]) => (
        <Fragment key={term}>
          <dt>{term}</dt>
          <dd>{value || '—'}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
