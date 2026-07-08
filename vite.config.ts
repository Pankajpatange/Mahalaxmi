import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      ignored: ['**']
    }
  },
  optimizeDeps: {
    noDiscovery: true,
    include: [],
    exclude: ['jspdf', 'html2canvas', 'lucide-react']
  }
})
