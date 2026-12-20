import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { GuestOnly, RequireAuth } from './shared/auth/RequireAuth';
import { AppLayout } from './shared/layouts/AppLayout';
import { RootLayout } from './shared/layouts/RootLayout';
import type { ScreenHandle } from './shared/layouts/ScreenStyles';

import { DiaryDetailPage } from './features/cultivation/diary/pages/DiaryDetailPage';
import { DiaryFormPage } from './features/cultivation/diary/pages/DiaryFormPage';
import { DiaryListPage } from './features/cultivation/diary/pages/DiaryListPage';
import { PlanDetailPage } from './features/cultivation/plan/pages/PlanDetailPage';
import { PlanFormPage } from './features/cultivation/plan/pages/PlanFormPage';
import { PlanListPage } from './features/cultivation/plan/pages/PlanListPage';
import { EnvironmentChangePage } from './features/environment/pages/EnvironmentChangePage';
import { EnvironmentIssuePage } from './features/environment/pages/EnvironmentIssuePage';
import { NotFoundPage } from './features/error/pages/NotFoundPage';
import { GreenhouseDetailPage } from './features/greenhouse/pages/GreenhouseDetailPage';
import { GreenhouseFormPage } from './features/greenhouse/pages/GreenhouseFormPage';
import { GreenhouseListPage } from './features/greenhouse/pages/GreenhouseListPage';
import { HomePage } from './features/home/pages/HomePage';
import { LandingPage } from './features/landing/pages/LandingPage';
import { LoginPage } from './features/member/pages/LoginPage';
import { MyPage } from './features/member/pages/MyPage';
import { SignupPage } from './features/member/pages/SignupPage';

/**
 * 화면 주소 목록.
 *
 * handle: 화면 CSS 이름(screen), body 클래스(bodyClass), 탭 제목(title). ScreenStyles가 읽는다.
 * 새 화면을 만들 때: features/<도메인>/pages에 컴포넌트를 만들고 아래에 한 줄 추가한다.
 * 로그인이 필요하면 AppLayout 아래(appRoutes)에, 아니면 publicRoutes·guestRoutes에 둔다.
 */
const screen = (name: string, title: string, bodyClass?: string): ScreenHandle => ({ screen: name, title, bodyClass });

/** 로그인 없이 볼 수 있는 화면 */
const publicRoutes: RouteObject[] = [
  { path: 'landing', element: <LandingPage />, handle: screen('home', '온실 재배관리 서비스', 'landing-shell') },
];

/** 로그인하지 않은 사람만 볼 화면 (로그인했으면 홈으로 이동) */
const guestRoutes: RouteObject[] = [
  { path: 'login', element: <LoginPage />, handle: screen('auth', '로그인', 'signed-out-page') },
  { path: 'signup', element: <SignupPage />, handle: screen('auth', '농민 회원가입', 'signup-shell') },
];

/** 로그인 후 화면 (상단바·메뉴·하단 탭바가 있는 AppLayout 안) */
const appRoutes: RouteObject[] = [
  { index: true, element: <HomePage />, handle: screen('home', '농장 현황') },
  { path: 'mypage', element: <MyPage />, handle: screen('mypage', '내정보') },

  { path: 'greenhouses', element: <GreenhouseListPage />, handle: screen('greenhouse', '온실 정보') },
  { path: 'greenhouses/new', element: <GreenhouseFormPage />, handle: screen('greenhouse', '온실 정보 등록') },
  { path: 'greenhouses/:greenhouseId', element: <GreenhouseDetailPage />, handle: screen('greenhouse', '온실 정보 상세') },
  { path: 'greenhouses/:greenhouseId/edit', element: <GreenhouseFormPage />, handle: screen('greenhouse', '온실 정보 수정') },

  // 고정 경로(environments)는 변수 경로(:greenhouseId)보다 우선하므로 순서와 상관없이 맞는다.
  { path: 'greenhouses/environments', element: <EnvironmentChangePage />, handle: screen('environment', '온실 환경변화') },
  { path: 'greenhouses/environment-issues', element: <EnvironmentIssuePage />, handle: screen('environment', '온실 환경 이슈') },

  { path: 'cultivation-plans', element: <PlanListPage />, handle: screen('plan', '작기계획') },
  { path: 'cultivation-plans/new', element: <PlanFormPage />, handle: screen('plan', '작기계획 등록') },
  { path: 'cultivation-plans/:planId', element: <PlanDetailPage />, handle: screen('plan', '작기계획 상세') },
  { path: 'cultivation-plans/:planId/edit', element: <PlanFormPage />, handle: screen('plan', '작기계획 수정') },

  { path: 'cultivation-diaries', element: <DiaryListPage />, handle: screen('diary', '재배일지작업') },
  { path: 'cultivation-diaries/new', element: <DiaryFormPage />, handle: screen('diary', '재배일지작업 등록') },
  { path: 'cultivation-diaries/:diaryId', element: <DiaryDetailPage />, handle: screen('diary', '재배일지작업 상세') },
  { path: 'cultivation-diaries/:diaryId/edit', element: <DiaryFormPage />, handle: screen('diary', '재배일지작업 수정') },
];

/** 예전 주소 → 새 주소 (북마크 호환) */
const redirects: RouteObject[] = [
  { path: 'index.html', element: <Navigate to="/" replace /> },
  { path: 'landing.html', element: <Navigate to="/landing" replace /> },
  { path: 'environments', element: <Navigate to="/greenhouses/environments" replace /> },
  { path: 'environment-issues', element: <Navigate to="/greenhouses/environment-issues" replace /> },
];

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      ...publicRoutes,
      ...redirects,
      { element: <GuestOnly />, children: guestRoutes },
      { element: <RequireAuth />, children: [{ element: <AppLayout />, children: appRoutes }] },
      { path: '*', element: <NotFoundPage />, handle: screen('auth error', '에러 404') },
    ],
  },
]);
