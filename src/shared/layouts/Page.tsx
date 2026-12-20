import type { ReactNode } from 'react';

interface PageProps {
  /** 상단 현재 위치 (예: '재배일지작업 / 목록') */
  crumb: ReactNode;
  children: ReactNode;
  mainClassName?: string;
}

/** 로그인 후 화면의 본문 틀. 각 화면은 이 안에 내용을 그린다. */
export function Page({ crumb, children, mainClassName }: PageProps) {
  return (
    <main className={mainClassName}>
      <nav className="crumb" aria-label="현재 위치">
        <span>{crumb}</span>
      </nav>
      <div className="page-content" id="main" tabIndex={-1}>
        {children}
      </div>
    </main>
  );
}
