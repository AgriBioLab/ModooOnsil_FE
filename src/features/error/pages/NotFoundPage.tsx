import { Link, useNavigate } from 'react-router';
import { BrandLockup } from '../../../shared/components/BrandLockup';
import { KrdsButton, KrdsLink } from '../../../shared/components/Krds';

/** 없는 주소로 들어왔을 때 보여 주는 화면 */
export function NotFoundPage() {
  const navigate = useNavigate();

  function goBack() {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  }

  return (
    <main className="minimal-error-wrap">
      <Link className="minimal-error-home-link" to="/" aria-label="모두의 온실 홈으로 이동">
        <BrandLockup />
      </Link>
      <section className="minimal-error-card" aria-labelledby="errorHeading">
        <p className="minimal-error-code">에러 404</p>
        <h1 id="errorHeading" className="minimal-error-title">
          페이지를 찾을 수 없습니다.
        </h1>
        <p className="minimal-error-desc">
          요청하신 페이지의 주소가 올바르지 않거나 변경·삭제되었습니다.
          <br />
          입력하신 주소(URL)를 다시 확인해 주세요.
        </p>
        <div className="minimal-error-actions">
          <KrdsLink to="/">메인으로 이동</KrdsLink>
          <KrdsButton variant="secondary" onClick={goBack}>
            이전 페이지로 이동
          </KrdsButton>
        </div>
      </section>
      <p className="minimal-error-copy">&copy; 2026 모두의온실. All rights reserved.</p>
    </main>
  );
}
