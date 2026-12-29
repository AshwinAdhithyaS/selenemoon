import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'graphics-core',
              test: /node_modules[\\/](?:three|three-stdlib|@react-three[\\/]fiber)[\\/]/,
              priority: 30,
              maxSize: 450_000,
            },
            {
              name: 'graphics-components',
              test: /node_modules[\\/](?:@react-three[\\/](?:drei|postprocessing)|postprocessing|stats-gl|@pmndrs)[\\/]/,
              priority: 20,
              maxSize: 450_000,
            },
            {
              name: 'motion-ui',
              test: /node_modules[\\/](?:framer-motion|lucide-react|zustand)[\\/]/,
              priority: 10,
              maxSize: 450_000,
            },
          ],
        },
      },
    },
  },
})
