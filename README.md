# 모두의 온실 · ModooOnsil FE

모두의 온실 화면 서버입니다. 화면(HTML/CSS/JS)은 이 저장소가 서빙하고, 데이터는 BE([ModooOnsil_BE](https://github.com/AgriBioLab/ModooOnsil_BE))의 `/api`를 사용합니다.

## 구조

```text
ModooOnsil_FE/
├── server/
│   ├── index.js    # Express 서버: 화면 서빙 + /api 프록시 + 404
│   └── routes.js   # 화면 주소 → legacy/pages HTML 표 (BE PageRouteConfig에서 이전)
├── legacy/         # BE에서 옮겨 온 정적 화면 (pages, css, js, img, fonts, vendor)
├── src/            # React + TypeScript (다음 단계에서 전환 예정, 아직 사용하지 않음)
└── .env.example    # PORT, BACKEND_URL 예시
```

브라우저는 FE 주소(기본 `http://localhost:5432`)로만 요청합니다. FE 서버가 `/api/**`를 BE(기본 `http://localhost:8881`)로 넘기므로 세션 쿠키(`JSESSIONID`)가 그대로 동작하고 CORS 설정이 필요 없습니다.

- 로그인: `POST /api/auth/login` (폼 전송, 성공 시 `/`, 실패 시 `/login?error`로 이동)
- 로그아웃: `POST /api/auth/logout`
- 로그인이 필요한 화면은 `legacy/js/common.js`가 확인해서 `/login`으로 보냅니다.

## 실행

Node.js 22 이상이 필요합니다. BE를 먼저 8881 포트로 실행합니다.

```bash
npm install
cp .env.example .env   # 필요하면 PORT, BACKEND_URL 수정
npm run dev            # 파일을 고치면 서버가 다시 시작됨
# 또는
npm start
```

`http://localhost:5432`로 접속합니다.

| 스크립트 | 내용 |
|---|---|
| `npm run dev` | Express 서버 (변경 감지 재시작) |
| `npm start` | Express 서버 |
| `npm run dev:react` | Vite 개발 서버 (React 전환용, 같은 5432 포트를 쓰므로 Express와 동시에 띄우지 않음) |
| `npm run build` / `npm run lint` | React 소스 빌드·린트 |
