import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // 允许用 localhost / 127.0.0.1 / 本机IP 访问
    port: 3000,
    strictPort: true,   // 若 3000 被占用直接报错，不自动换端口
    proxy: {
      // 开发时所有 API 请求走代理到 8000，避免跨域导致 405；仅对 Accept 含 application/json 的请求代理，其余（如直接打开 /accounts/25）返回 SPA
      '^/(accounts|platforms|auth|metrics|dashboard|assets|drafts|distribution_tasks|leads|kpi|roles|tasks|health|brands)': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        bypass(req) {
          const accept = req.headers.accept || ''
          if (accept.includes('text/html')) return '/index.html'
          return null
        },
      },
    },
  },
})
