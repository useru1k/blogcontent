/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cyber: {
          dark: '#0a0d14',
          card: '#111622',
          border: '#1e293b',
          accent: '#06b6d4',
          hover: '#1b2234',
          cve: '#ef4444'
        }
      }
    },
  },
  plugins: [],
}
