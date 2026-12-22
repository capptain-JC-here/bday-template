import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { birthdayConfig } from './src/config/birthday.js'

const injectPageTitle = () => ({
  name: 'inject-birthday-page-title',
  transformIndexHtml(html) {
    return html.replace(/<title>.*<\/title>/, `<title>${birthdayConfig.pageTitle}</title>`)
  },
})

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  plugins: [
    react(),
    tailwindcss(),
    injectPageTitle(),
  ],
})
