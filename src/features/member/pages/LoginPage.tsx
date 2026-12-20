import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../../shared/auth/auth';
import { login } from '../../../shared/auth/authApi';
import { BrandLockup } from '../../../shared/components/BrandLockup';
import { KrdsButton, KrdsInput } from '../../../shared/components/Krds';

export function LoginPage() {
  const { refresh } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await login(username, password);
      // 회원 정보가 채워지면 GuestOnly(router.tsx)가 홈으로 보낸다.
      await refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '로그인하지 못했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <a className="skip-link" href="#signedOutOverlay">
        본문 바로가기
      </a>
      <main id="signedOutOverlay" className="signed-out" tabIndex={-1}>
        <section className="signed-out-card" aria-labelledby="loginTitle">
          <Link className="login-brand" to="/" aria-label="모두의 온실">
            <BrandLockup />
          </Link>
          <h1 id="loginTitle">로그인</h1>
          <form className="login-form" onSubmit={handleSubmit} onInput={() => setError('')}>
            <div className="form-group">
              <label className="form-label" htmlFor="loginUsername">
                아이디
              </label>
              <KrdsInput
                id="loginUsername"
                type="text"
                maxLength={20}
                autoComplete="username"
                required
                value={username}
                onChange={event => setUsername(event.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="loginPassword">
                비밀번호
              </label>
              <div className="auth-input-row">
                <KrdsInput
                  id="loginPassword"
                  type={showPassword ? 'text' : 'password'}
                  maxLength={20}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                />
                <KrdsButton variant="secondary" aria-controls="loginPassword" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                </KrdsButton>
              </div>
            </div>
            <p className="auth-feedback" role="alert" data-state="error">
              {error}
            </p>
            <KrdsButton type="submit" disabled={submitting}>
              로그인
            </KrdsButton>
            <div className="auth-links">
              <span>처음이신가요?</span>
              <Link to="/signup">회원가입</Link>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}
