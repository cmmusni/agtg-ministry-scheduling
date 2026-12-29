import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

export default defineConfig({
  plugins: [react()],
  // 5173 is used by agtg-membership-fe.
  server: { port: 5174, strictPort: true },
})
