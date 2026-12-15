// 화면 주소 → legacy/pages 아래 정적 HTML.
// BE의 PageRouteConfig를 옮긴 표다. 주소의 id·화면 종류(등록/상세/수정)는 /js/common.js가 읽는다.
//
// 주의: Express는 등록 순서대로 주소를 맞춘다. 고정 경로(/greenhouses/new 등)를
// 변수 경로(/greenhouses/:greenhouseId)보다 먼저 둔다.
export const pageRoutes = [
  // 홈 (로그인하지 않았으면 home.js가 /landing.html로 보냄)
  ['/', 'index.html'],
  ['/index.html', 'index.html'],

  // 회원
  ['/login', 'member/login.html'],
  ['/signup', 'member/signup.html'],
  ['/mypage', 'member/mypage.html'],

  // 온실 환경변화 · 환경 이슈
  ['/greenhouses/environments', 'greenhouse/environmentChangeList.html'],
  ['/environments', 'greenhouse/environmentChangeList.html'],
  ['/greenhouses/environment-issues', 'greenhouse/environmentIssueList.html'],
  ['/environment-issues', 'greenhouse/environmentIssueList.html'],

  // 온실
  ['/greenhouses', 'greenhouse/greenhouseList.html'],
  ['/greenhouses/new', 'greenhouse/greenhouseForm.html'],
  ['/greenhouses/:greenhouseId', 'greenhouse/greenhouseDetail.html'],
  ['/greenhouses/:greenhouseId/edit', 'greenhouse/greenhouseForm.html'],

  // 작기계획 (목록·상세·등록·수정을 한 페이지에서 JS로 전환)
  ['/cultivation-plans', 'cultivation/plan/cultivationPlanList.html'],
  ['/cultivation-plans/new', 'cultivation/plan/cultivationPlanList.html'],
  ['/cultivation-plans/:planId', 'cultivation/plan/cultivationPlanList.html'],
  ['/cultivation-plans/:planId/edit', 'cultivation/plan/cultivationPlanList.html'],

  // 재배일지
  ['/cultivation-diaries', 'cultivation/diary/cultivationDiaryList.html'],
  ['/cultivation-diaries/new', 'cultivation/diary/cultivationDiaryForm.html'],
  ['/cultivation-diaries/:diaryId', 'cultivation/diary/cultivationDiaryDetail.html'],
  ['/cultivation-diaries/:diaryId/edit', 'cultivation/diary/cultivationDiaryForm.html'],
];
