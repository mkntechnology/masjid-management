/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#f4f7f6',
          100: '#eef2f1',
          200: '#e2e8e6',
          300: '#cfd8d5',
        },
        emerald2: {
          50: '#eef7f4',
          100: '#d7ebe4',
          600: '#17705e',
          700: '#0f5c4d',
          800: '#0c4a3e',
        },
        brand: {
          50: '#eef7f5',
          100: '#d7ece7',
          200: '#aedad0',
          300: '#7fc2b3',
          400: '#4fa392',
          500: '#2f8574',
          600: '#1a6e5d',
          700: '#0f5c4d',
          800: '#0b463a',
          900: '#09382f',
          950: '#052421',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        amiri: ['Amiri', '"Playfair Display"', 'serif'],
      },
    },
  },
  plugins: [],
};
