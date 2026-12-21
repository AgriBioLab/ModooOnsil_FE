// 배포용 FE 서버: 빌드된 React 앱(dist/)을 서빙하고 /api 요청은 BE로 프록시한다.
// 개발 중에는 `npm run dev`(Vite)를 쓰고, 이 서버는 `npm run build` 뒤 `npm start`로 띄운다.
// 브라우저는 FE 주소 하나로만 요청하므로 CORS가 필요 없다. 로그인 토큰(JWT)은 Authorization 헤더로 그대로 넘긴다.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

const PORT = Number(process.env.PORT ?? 5432);
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:8881';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const app = express();
app.disable('x-powered-by');

// 1) /api(API)와 /files(사진 파일) → BE. app.use('/api', ...)로 마운트하면 /api가 잘린 채 넘어가므로 pathFilter를 쓴다.
app.use(
  createProxyMiddleware({
    target: BACKEND_URL,
    changeOrigin: true,
    xfwd: true,
    pathFilter: ['/api', '/files'],
  }),
);

// 2) 빌드 결과물. assets/ 파일 이름에는 내용 해시가 붙으므로 오래 캐시해도 된다.
app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true }));
app.use(express.static(dist, { index: false }));

// 3) 그 밖의 주소는 모두 index.html. 어떤 화면을 보여 줄지는 React Router(src/router.tsx)가 정한다.
app.use((req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(dist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`[modooonsil-fe] http://localhost:${PORT} (api → ${BACKEND_URL})`);
});
