import { useState, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useMember } from '../../../shared/auth/auth';
import { Page } from '../../../shared/layouts/Page';
import { FarmInfoTab } from '../components/FarmInfoTab';
import { MemberInfoTab } from '../components/MemberInfoTab';

const TABS = [
  { key: 'info', label: '농장정보' },
  { key: 'pw', label: '농민 회원정보' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

/** 내정보: 농장정보 · 농민 회원정보 탭. 탭은 주소의 ?tab= 값으로 정한다. */
export function MyPage() {
  const member = useMember();
  const [params, setParams] = useSearchParams();
  const [farmEditing, setFarmEditing] = useState(false);
  const tabParam = params.get('tab') || params.get('view');
  const tab: TabKey = tabParam === 'pw' ? 'pw' : 'info';

  function openTab(key: TabKey) {
    setFarmEditing(false);
    setParams(key === 'info' ? {} : { tab: key }, { replace: true });
  }

  /** 탭 목록에서 화살표·Home·End 키로 포커스 이동 */
  function handleTabKey(event: KeyboardEvent, index: number) {
    const destinations: Record<string, number> = {
      ArrowLeft: (index + TABS.length - 1) % TABS.length,
      ArrowRight: (index + 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    };
    const destination = destinations[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    document.getElementById(`profile-tab-${TABS[destination].key}`)?.focus();
  }

  return (
    <Page crumb={`내정보 / ${TABS.find(item => item.key === tab)?.label}`} mainClassName="profile-page">
      <div className="pagehead">
        <div>
          <h1>{farmEditing ? '내정보 수정' : '내정보'}</h1>
        </div>
      </div>
      <section className="profile-summary-card" aria-label="농장 요약">
        <div className="profile-summary-title">
          <p className="profile-farm-title">{member.farmName || '—'}</p>
        </div>
        <p>
          {member.displayName || '—'} · {member.mainCrop || '품목 미등록'}
        </p>
      </section>
      <div className="tabbar profile-tabbar" role="tablist" aria-label="내정보 메뉴">
        {TABS.map((item, index) => (
          <button
            key={item.key}
            type="button"
            className="tabbtn"
            id={`profile-tab-${item.key}`}
            role="tab"
            aria-selected={item.key === tab}
            aria-controls={`profile-panel-${item.key}`}
            onClick={() => item.key !== tab && openTab(item.key)}
            onKeyDown={event => handleTabKey(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="profile-tab-panel" id={`profile-panel-${tab}`} role="tabpanel" aria-labelledby={`profile-tab-${tab}`} tabIndex={0}>
        {tab === 'info' && <FarmInfoTab onEditingChange={setFarmEditing} />}
        {tab === 'pw' && <MemberInfoTab />}
      </div>
    </Page>
  );
}
