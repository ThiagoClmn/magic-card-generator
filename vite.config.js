import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativo: o build funciona tanto em https://<usuario>.github.io/magic-card-generator/ quanto localmente.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'node',
  },
})
