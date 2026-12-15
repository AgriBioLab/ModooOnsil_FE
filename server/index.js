// FE 서버: 화면(legacy 정적 HTML/CSS/JS)을 서빙하고 /api 요청은 BE로 프록시한다.
// 브라우저는 FE 주소 하나로만 요청하므로 CORS가 필요 없다. 로그인 토큰(JWT)은 Authorization 헤더로 그대로 넘긴다.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { pageRoutes } from './routes.js';

const PORT = Number(process.env.PORT ?? 5432);
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:8881';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'legacy');
const pagesDir = path.join(root, 'pages');

const app = express();
app.disable('x-powered-by');

// 1) /api → BE. 본문을 그대로 넘겨야 하므로 express.json() 같은 body parser보다 먼저 둔다.
//    app.use('/api', ...)로 마운트하면 /api가 잘린 채 넘어가므로 pathFilter를 쓴다.
//    autoRewrite: 로그인 성공·실패 리다이렉트(Location: http://localhost:8881/...)를 FE 주소로 바꾼다.
app.use(createProxyMiddleware({
  target: BACKEND_URL,
  changeOrigin: true,
  autoRewrite: true,
  xfwd: true,
  pathFilter: '/api',
}));

// 2) 정적 리소스 (BE StaticResourceConfig와 같은 7일 캐시)
const assetOptions = { maxAge: '7d', fallthrough: true, index: false };
for (const dir of ['css', 'js', 'img', 'fonts', 'vendor']) {
  app.use(`/${dir}`, express.static(path.join(root, dir), assetOptions));
}

// 3) 화면 주소 → HTML (캐시하지 않음)
const sendPage = file => (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(file, { root: pagesDir });
};
for (const [route, file] of pageRoutes) {
  app.get(route, sendPage(file));
}

// 4) 최상위 정적 HTML (landing.html, preparing.html 등)
app.use(express.static(root, { index: false, maxAge: 0 }));

// 5) 그 밖의 주소는 404 화면
app.use((req, res) => {
  res.status(404).sendFile('error/404.html', { root });
});

app.listen(PORT, () => {
  console.log(`[modooonsil-fe] http://localhost:${PORT} (api → ${BACKEND_URL})`);
});
