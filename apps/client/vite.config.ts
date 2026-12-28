import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `--mode single` đóng gói thành một file HTML để gửi bản chơi thử.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  // Khi phát triển: `npm run dev:server` chạy server ở cổng 3000, trang gọi qua cùng địa chỉ.
  server: { proxy: { '/socket.io': { target: 'http://localhost:3000', ws: true } } },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000, outDir: mode === 'single' ? 'dist-single' : 'dist' },
}))
