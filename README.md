# 모두의 온실 · ModooOnsil FE

모두의 온실 화면(React)입니다. 데이터는 BE([ModooOnsil_BE](https://github.com/AgriBioLab/ModooOnsil_BE))의 `/api`를 사용합니다.

## 기술 스택

| 구분        | 기술                                                                            |
| ----------- | ------------------------------------------------------------------------------- |
| 화면        | React 19 + TypeScript, React Router 8, Vite 8                                   |
| API 호출    | axios (`src/shared/api/client.ts`)                                              |
| 디자인      | KRDS(디지털 정부 디자인 시스템) 일부 + 자체 CSS, 모바일 전용(PC는 가운데 480px) |
| 배포용 서버 | Node.js, Express 5, http-proxy-middleware (`server/index.js`)                   |
| 린트·포맷   | ESLint (react-hooks, react-refresh), Prettier                                   |
| 실행 환경   | Docker (`Dockerfile`)                                                           |

## 동작 방식

브라우저는 FE 주소(기본 `http://localhost:5432`)로만 요청합니다. `/api/**`(API)와 `/files/**`(작업 사진)는 BE(기본 `http://localhost:8881`)로 넘어가므로 CORS 설정이 필요 없습니다.

- 개발: Vite 개발 서버가 `/api`·`/files`를 `.env`의 `BACKEND_URL`로 프록시합니다 (`vite.config.ts`).
- 배포: `npm run build`로 만든 `dist/`를 Express가 서빙하고 `/api`·`/files`를 BE로 프록시합니다. 그 밖의 주소는 모두 `index.html`을 돌려주고, 어떤 화면을 그릴지는 React Router가 정합니다.
- 로그인: `POST /api/auth/login` 응답의 `Authorization` 헤더(JWT)를 localStorage(`modooonsil.token`)에 저장해 API 요청마다 붙입니다. API가 401을 주면 토큰을 지우고 로그인 화면으로 보냅니다 (`src/shared/api/client.ts`).

## 실행

필요 버전: Node.js 22.22 이상 (React Router 8 요구사항). BE를 먼저 8881 포트로 실행해 둡니다.

```bash
git clone --branch dev https://github.com/AgriBioLab/ModooOnsil_FE.git
cd ModooOnsil_FE
npm install
cp .env.example .env   # 필요하면 값 수정
npm run dev
```

`http://localhost:5432`로 접속합니다.

`.env` 예시 (`.env`는 커밋하지 않습니다):

```dotenv
# 배포용 서버(npm start) 포트 (기본 5432). npm run dev는 vite.config.ts의 5432 고정
PORT=5432
# /api·/files 요청을 보낼 BE 주소 (기본 http://localhost:8881). dev·start 모두 사용
BACKEND_URL=http://localhost:8881
```

| 스크립트         | 내용                                                 |
| ---------------- | ---------------------------------------------------- |
| `npm run dev`    | Vite 개발 서버 (저장하면 화면이 바로 바뀜)           |
| `npm run build`  | 타입 검사 후 `dist/`로 빌드                          |
| `npm start`      | `dist/`를 서빙하는 Express 서버 (배포용, 먼저 build) |
| `npm run lint`   | ESLint                                               |
| `npm run format` | Prettier로 코드 모양 맞추기 (`.prettierrc.json`)     |

### Docker로 실행

```bash
docker build -t modooonsil-fe .
docker run --rm -p 5432:5432 -e BACKEND_URL=http://host.docker.internal:8881 modooonsil-fe
```

이미지는 `npm run build` 결과와 `server/`만 담아 Express(`node server/index.js`)로 실행합니다. 설정은 `.env` 대신 환경변수(`PORT`, `BACKEND_URL`)로 넘깁니다. 컨테이너 안의 `localhost`는 컨테이너 자신이므로 `BACKEND_URL`에는 BE 주소(같은 compose면 서비스 이름, 내 PC의 BE면 `host.docker.internal`)를 씁니다.

> 재배일지 AI 작성의 음성 입력은 브라우저가 HTTPS에서만 마이크를 허용해서, HTTPS를 적용하기 전까지 꺼 두었습니다 (`useSpeechInput.ts`).

## 폴더 구조

```text
src/
├── main.tsx, App.tsx      # 시작점
├── router.tsx             # 화면 주소 목록 (어떤 주소에 어떤 화면을 그릴지)
├── styles/                # 전체 공통 CSS (index.css가 불러오는 순서를 정함)
│   ├── krds-tokens.css    #   KRDS 색·글꼴 변수
│   ├── krds.css           #   KRDS 컴포넌트 중 쓰는 것만 남긴 사본
│   └── base/              #   레이아웃·공통 컴포넌트·모바일·달력 CSS
├── assets/                # 글꼴·이미지
├── shared/                # 여러 화면이 같이 쓰는 코드
│   ├── api/               #   API 호출 (axios `request`, 토큰 저장)
│   ├── auth/              #   로그인 회원 정보, 로그인 필요 화면 보호
│   ├── layouts/           #   상단바·메뉴·하단 탭바, 화면 틀(Page)
│   ├── components/        #   알림(toast), 확인창(confirm), 표, 쪽 번호, 달력 등
│   └── utils/             #   날짜·숫자 표시, 공통 훅
└── features/              # 기능(도메인)별 화면
    ├── landing/ home/ error/  #   서비스 소개 · 홈 · 404
    ├── member/            #   로그인·회원가입·내정보
    ├── greenhouse/        #   온실
    ├── environment/       #   온실 환경변화·환경 이슈
    ├── crop-standard/     #   품목·생육단계 기준 (API만)
    └── cultivation/
        ├── plan/          #   작기계획
        ├── diary/         #   재배일지·작업, 작업 사진, AI 작성
        └── template/      #   작업 템플릿 (API만)
```

기능 폴더 안은 모두 같은 모양입니다.

| 파일               | 내용                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `types.ts`         | API 응답·요청 타입, 화면에서 쓰는 상수                                                       |
| `api.ts`           | 그 기능의 API 호출 함수 (`shared/api`의 `request` 사용, 컴포넌트에서 axios를 직접 쓰지 않음) |
| `pages/*Page.tsx`  | 주소 하나에 해당하는 화면                                                                    |
| `components/*.tsx` | 그 기능 안에서만 쓰는 화면 조각                                                              |
| `<기능>.css`       | 그 기능 화면 전용 CSS                                                                        |

## 화면 추가하기

1. `features/<기능>/pages/새Page.tsx`를 만듭니다. 로그인 후 화면은 `<Page crumb="...">`로 감쌉니다.
2. `src/router.tsx`에 주소를 한 줄 추가합니다. 로그인이 필요한 화면은 `appRoutes`에 넣습니다.
3. `handle: screen('<CSS 이름>', '<탭 제목>')`으로 화면 CSS 이름을 정합니다.

## CSS 규칙

- 화면 전용 CSS(`features/**/*.css`)의 규칙은 모두 `:where(body[data-screen~="이름"])` 안에 있습니다. `router.tsx`의 `handle.screen` 값이 `body[data-screen]`에 들어가므로, 다른 화면의 같은 클래스 이름과 섞이지 않습니다. 새 규칙도 같은 방식으로 씁니다.
- `:where()`라서 우선순위(specificity)는 올라가지 않습니다. 덮어쓰기 순서는 `styles/index.css`의 import 순서를 따릅니다.
- 모바일 카드형 목록은 `shared/components/CardTable`을 쓰면 `base/mobile.css`가 처리합니다.

## 브랜치 · PR 규칙

- 기본 브랜치는 `dev`입니다. 작업 브랜치를 만들어 `dev`로 PR을 올립니다.
- 커밋·PR 제목: `말머리: 내용 (MOD-xxx)` 예) `feat: 로그인 화면 구현 (MOD-15)`
  - 말머리: `feat`, `fix`, `refactor`, `chore`, `docs` 등
  - Jira 이슈 키는 `MOD-xxx`를 씁니다.
- PR 본문은 `.github/PULL_REQUEST_TEMPLATE.md` 양식을 따릅니다.

## 배포

CI/CD는 추후 구성합니다.
