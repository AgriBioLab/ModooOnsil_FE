import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { BrandLockup } from '../../../shared/components/BrandLockup';
import { StepIndicator, KrdsLink } from '../../../shared/components/Krds';
import { isConflict, register } from '../api';
import type { Feedback } from '../components/AuthField';
import { SignupCertificationStep } from '../components/SignupCertificationStep';
import { SignupMemberStep } from '../components/SignupMemberStep';
import { EMPTY_DRAFT, optional, type SignupField } from '../signup';

const STEPS = ['회원정보 입력', '농업경영체 인증', '완료'];

interface Completed {
  farmName: string;
  displayName: string;
  username: string;
  certification: string;
}

/** 회원가입: 1) 회원정보 입력 → 2) 농업경영체 인증(선택) → 3) 완료 */
export function SignupPage() {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [businessNumber, setBusinessNumber] = useState('');
  const [certRequested, setCertRequested] = useState(false);
  const [conflict, setConflict] = useState<Partial<Record<SignupField, Feedback>>>();
  const [completed, setCompleted] = useState<Completed>();
  const stepTitle = useRef<HTMLHeadingElement>(null);
  const focusedStep = useRef(step);

  // 단계가 바뀌면 단계 제목으로 포커스를 옮긴다 (화면 읽기 프로그램 사용자 안내). 처음 열 때는 옮기지 않는다.
  useEffect(() => {
    if (focusedStep.current === step) return;
    focusedStep.current = step;
    stepTitle.current?.focus();
  }, [step]);

  async function submit() {
    // 인증 요청 버튼을 누르지 않았어도 등록번호가 있으면 함께 보내 "인증 대기중"으로 가입한다.
    const number = businessNumber.trim();
    try {
      await register({
        farmName: draft.farmName.trim(),
        displayName: draft.displayName.trim(),
        username: draft.username.trim(),
        password: draft.password,
        email: optional(draft.email),
        phone: optional(draft.phone),
        address: optional(draft.address),
        addressDetail: optional(draft.addressDetail),
        mainCrop: optional(draft.mainCrop),
        description: optional(draft.description),
        businessNumber: number || null,
      });
    } catch (error) {
      if (!isConflict(error)) throw error;
      setConflict({ username: { message: '이미 사용 중인 아이디 또는 이메일입니다.', state: 'error' } });
      setStep(0);
      return;
    }
    setCompleted({
      farmName: draft.farmName.trim(),
      displayName: draft.displayName.trim(),
      username: draft.username.trim(),
      certification: number ? '인증 대기중' : '미인증',
    });
    setDraft(EMPTY_DRAFT);
    setStep(2);
  }

  return (
    <>
      <a className="skip-link" href="#signupOverlay">
        본문 바로가기
      </a>
      <header className="signup-topbar">
        <Link className="signup-topbar-brand" to="/" aria-label="모두의 온실">
          <BrandLockup />
          <span className="signup-topbar-sub">재배 관리</span>
        </Link>
        <Link className="btn xs header-btn signup-topbar-btn" to="/login">
          로그인 화면
        </Link>
      </header>
      <main id="signupOverlay" className="signup-container" tabIndex={-1}>
        <nav className="crumb" aria-label="현재 위치">
          처음 화면 &rsaquo; 농민 회원가입
        </nav>
        <h1>농민 회원가입</h1>
        <StepIndicator steps={STEPS} current={step} label="회원가입 단계" />
        <section className="panel signup-panel" aria-labelledby="signupStepTitle">
          <div className="panel-head">
            <h2 id="signupStepTitle" tabIndex={-1} ref={stepTitle}>
              {STEPS[step]}
            </h2>
          </div>
          <div className="panel-body">
            {step === 0 && (
              <SignupMemberStep
                key={conflict ? 'conflict' : 'form'}
                draft={draft}
                onChange={setDraft}
                initialFeedback={conflict}
                onNext={() => {
                  setConflict(undefined);
                  setStep(1);
                }}
              />
            )}
            {step === 1 && (
              <SignupCertificationStep
                businessNumber={businessNumber}
                requested={certRequested}
                onChange={(value, requested) => {
                  setBusinessNumber(value);
                  setCertRequested(requested);
                }}
                onPrevious={() => setStep(0)}
                onSubmit={submit}
              />
            )}
            {step === 2 && completed && (
              <div className="login-form">
                <p className="signup-complete-copy">회원가입이 완료되었습니다.</p>
                <dl className="profile-facts">
                  <dt>농장명</dt>
                  <dd>{completed.farmName}</dd>
                  <dt>대표자명</dt>
                  <dd>{completed.displayName}</dd>
                  <dt>아이디</dt>
                  <dd>{completed.username}</dd>
                  <dt>농업경영체 인증</dt>
                  <dd>{completed.certification}</dd>
                </dl>
                <div className="signup-actions">
                  <KrdsLink to="/login">로그인으로 이동</KrdsLink>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      <footer className="signup-footer">
        <strong>모두의온실</strong>
        <span>농민 누구나 쉽고 간편하게 쓰는 온실 재배관리</span>
      </footer>
    </>
  );
}
