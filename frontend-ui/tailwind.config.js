/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: '#0f172a', // Premium deep slate background
        neonAccent: '#3b82f6', // Electric blue for buttons/highlights
      }
    },
  },
  plugins: [],
}