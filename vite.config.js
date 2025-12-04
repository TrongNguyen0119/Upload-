import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Cho phép kết nối qua IP/Network
    // Thêm dòng này để sửa lỗi Blocked request trên ngrok
    allowedHosts: true 
  }
})