import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // .env의 BACKEND_URL (없으면 로컬 BE 8881)
  const backendUrl = loadEnv(mode, process.cwd(), '').BACKEND_URL || 'http://localhost:8881';

  return {
    plugins: [react()],
    server: {
      port: 5432,
      // 개발 중 /api 요청과 /files(사진 파일) 요청은 BE로 넘긴다. 브라우저는 FE 주소 하나만 보므로 CORS가 필요 없다.
      proxy: {
        '/api': { target: backendUrl, changeOrigin: true },
        '/files': { target: backendUrl, changeOrigin: true },
      },
    },
  };
});
