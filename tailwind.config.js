/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#2c747b', dark: '#1f565b', light: '#e6f1f2' },
        ink: '#1c2434',
      },
    },
  },
  plugins: [],
}
