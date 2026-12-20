import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useConfirm } from '../../../shared/components/confirm';
import { Facts } from '../../../shared/components/Facts';
import { useToast } from '../../../shared/components/toast';
import { Page } from '../../../shared/layouts/Page';
import { withUnit } from '../../../shared/utils/format';
import { deleteGreenhouse, fetchGreenhouse } from '../api';
import { GreenhouseImage } from '../components/GreenhouseImage';
import type { Greenhouse } from '../types';

/** 온실 상세 */
export function GreenhouseDetailPage() {
  const { greenhouseId = '' } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const confirm = useConfirm();
  const [house, setHouse] = useState<Greenhouse>();
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchGreenhouse(greenhouseId)
      .then(setHouse)
      .catch((failure: Error) => setError(failure.message));
  }, [greenhouseId]);

  async function handleDelete() {
    if (!house) return;
    if (!(await confirm({ title: '온실 삭제', message: `‘${house.greenhouseName}’ 온실을 삭제할까요?`, action: '삭제' }))) return;
    setDeleting(true);
    try {
      await deleteGreenhouse(greenhouseId);
      navigate('/greenhouses');
      notify('온실을 삭제했습니다.');
    } catch (failure) {
      setDeleting(false);
      notify((failure as Error).message);
    }
  }

  const name = house?.greenhouseName || '이름 없음';
  const facts: Array<[string, string]> = house
    ? [
        ['등록 면적', withUnit(house.registeredArea, ' ㎡')],
        ['동 수', withUnit(house.buildingCount, '동')],
        ['피복형태', house.coverType || '—'],
        ['배지형태', house.mediumType || '—'],
        ['측고', withUnit(house.sideHeight, ' m')],
        ['폭', withUnit(house.width, ' m')],
        ['길이', withUnit(house.length, ' m')],
      ]
    : [];

  return (
    <Page crumb="온실 / 온실 정보 / 상세">
      <div className="pagehead">
        <div>
          <h1>온실 정보 상세</h1>
        </div>
      </div>
      <div className="module-scroll">
        <section className="panel" aria-label="온실 상세 정보">
          <div className="panel-head">
            <div className="panel-head-title">
              <p className="panel-title">{house ? name : '—'}</p>
            </div>
          </div>
          <div className="panel-body">
            {house && (
              <div id="ghDetailBody">
                <div id="ghDetailLayout" className="gh-detail-layout">
                  <div className="gh-photo-box">
                    <GreenhouseImage className="gh-detail-photo" src={house.greenhouseImageUrl} alt={`${name} 사진`} />
                  </div>
                  <Facts className="profile-facts facts-2col" items={facts} />
                </div>
              </div>
            )}
            {error && (
              <p className="empty" role="alert">
                {error}
              </p>
            )}
          </div>
        </section>
        <div className="module-actions detail-action-bar">
          <Link className="btn" to="/greenhouses">
            목록
          </Link>
          <button type="button" className="btn danger" disabled={!house || deleting} onClick={handleDelete}>
            삭제
          </button>
          <Link className="btn main" to={`/greenhouses/${greenhouseId}/edit`} aria-disabled={!house}>
            수정
          </Link>
        </div>
      </div>
    </Page>
  );
}
