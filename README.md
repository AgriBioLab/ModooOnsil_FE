# 모두의 온실 · ModooOnsil FE

모두의 온실 화면 서버입니다. 화면(HTML/CSS/JS)은 이 저장소가 서빙하고, 데이터는 BE([ModooOnsil_BE](https://github.com/AgriBioLab/ModooOnsil_BE))의 `/api`를 사용합니다.

## 기술 스택

| 구분 | 기술 |
|---|---|
| 화면 서버 | Node.js, Express 5, http-proxy-middleware |
| 현재 화면 | 정적 HTML/CSS/바닐라 JS (`legacy/`) |
| 전환 예정 | React 19 + TypeScript + Vite (`src/`, 아직 사용하지 않음) |
| 린트 | ESLint |

## 동작 방식

브라우저는 FE 주소(기본 `http://localhost:5432`)로만 요청합니다. FE 서버가 `/api/**`를 BE(기본 `http://localhost:8881`)로 넘기므로 세션 쿠키(`JSESSIONID`)가 그대로 동작하고 CORS 설정이 필요 없습니다.

- 로그인: `POST /api/auth/login` (폼 전송, 성공 시 `/`, 실패 시 `/login?error`로 이동)
- 로그아웃: `POST /api/auth/logout`
- 로그인이 필요한 화면은 `legacy/js/common.js`가 확인해서 `/login`으로 보냅니다.

## 실행

필요 버전: Node.js 22.12 이상. BE를 먼저 8881 포트로 실행해 둡니다.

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
# FE 서버 포트 (기본 5432)
PORT=5432
# /api 요청을 보낼 BE 주소 (기본 http://localhost:8881)
BACKEND_URL=http://localhost:8881
```

| 스크립트 | 내용 |
|---|---|
| `npm run dev` | Express 서버 (파일 변경 시 자동 재시작) |
| `npm start` | Express 서버 |
| `npm run dev:react` | Vite 개발 서버 (React 전환용. 같은 5432 포트라 Express와 동시에 띄우지 않음) |
| `npm run build` / `npm run lint` | React 소스 빌드 / 린트 |

## 폴더 구조

```text
ModooOnsil_FE/
├── server/
│   ├── index.js    # Express 서버: 화면 서빙 + /api 프록시 + 404
│   └── routes.js   # 화면 주소 → legacy/pages HTML 매핑
├── legacy/         # 현재 화면 (pages, css, js, img, fonts, vendor)
├── src/            # React + TypeScript (전환 예정)
├── public/         # Vite 정적 파일
└── .env.example    # 환경변수 예시
```

새 화면 주소를 추가할 때는 `server/routes.js`에 등록합니다. 고정 경로(`/greenhouses/new`)를 변수 경로(`/greenhouses/:greenhouseId`)보다 먼저 둡니다.

## 브랜치 · PR 규칙

- 기본 브랜치는 `dev`입니다. 작업 브랜치를 만들어 `dev`로 PR을 올립니다.
- 커밋·PR 제목: `말머리: 내용 (MOD-xxx)` 예) `feat: 로그인 화면 구현 (MOD-15)`
  - 말머리: `feat`, `fix`, `refactor`, `chore`, `docs` 등
  - Jira 이슈 키는 `MOD-xxx`를 씁니다.
- PR 본문은 `.github/PULL_REQUEST_TEMPLATE.md` 양식을 따릅니다.

## 배포

CI/CD는 추후 구성합니다.
