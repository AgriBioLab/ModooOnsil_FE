import { Link } from 'react-router';
import heroPhoto from '../../../assets/images/gh-a.jpg';
import { BrandLockup } from '../../../shared/components/BrandLockup';
import { Icon, type IconName } from '../../../shared/components/Icon';
import { Badge } from '../../../shared/components/Krds';

const FEATURES: Array<{ title: string; icon: IconName }> = [
  { title: '재배일지', icon: 'diary' },
  { title: '작기계획', icon: 'plan' },
  { title: '온실·환경관리', icon: 'greenhouse' },
];

const STEPS = ['1. 회원가입', '2. 온실 · 작기 등록', '3. 재배 일지 · 온실 현황 관리'];

/** 로그인하지 않은 사람이 처음 보는 서비스 소개 화면 */
export function LandingPage() {
  return (
    <>
      <a className="skip-link" href="#landingMain">
        본문 바로가기
      </a>
      <header className="landing-topbar">
        <div className="landing-topbar-inner">
          <Link className="landing-brand" to="/" aria-label="모두의 온실">
            <BrandLockup />
          </Link>
        </div>
      </header>
      <main id="landingMain" className="landing-main" tabIndex={-1}>
        <section className="landing-hero" aria-label="서비스 소개">
          <div className="landing-hero-copy">
            <Badge tone="success">데이터 기반 디지털 스마트농업</Badge>
            <h1>
              농민 누구나 쉽고 간편하게 쓰는
              <br />
              온실 재배관리
            </h1>
            <p>재배일지와 환경 데이터를 한 곳에 모아 체감형 디지털 영농을 지원합니다.</p>
            <div className="landing-hero-actions">
              <Link className="btn main" to="/login">
                로그인하기
              </Link>
              <Link className="btn" to="/signup">
                농민 회원가입
              </Link>
            </div>
          </div>
          <div className="landing-hero-visual" aria-hidden="true">
            <img className="landing-hero-photo" src={heroPhoto} alt="" />
          </div>
        </section>
        <section className="landing-section landing-steps-box" aria-label="주요 기능 안내">
          <p className="landing-section-title">주요 서비스</p>
          <div className="landing-features">
            {FEATURES.map(feature => (
              <article key={feature.title} className="landing-feature-card">
                <div className="landing-feature-icon" aria-hidden="true">
                  <Icon name={feature.icon} />
                </div>
                <div className="landing-card-title">{feature.title}</div>
              </article>
            ))}
          </div>
        </section>
        <section className="landing-section landing-steps-box" aria-label="이용 순서">
          <p className="landing-section-title">이용 안내</p>
          <ol className="landing-steps">
            {STEPS.map(step => (
              <li key={step}>
                <div className="landing-step-title">{step}</div>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <span className="landing-footer-brand">모두의온실</span>
          <span>농민 누구나 쉽고 간편하게 쓰는 온실 재배관리</span>
        </div>
      </footer>
    </>
  );
}
