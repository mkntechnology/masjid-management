/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf3f3',
          100: '#fde5e5',
          200: '#fbd0d0',
          300: '#f6b0b0',
          400: '#ee8282',
          500: '#e25252',
          600: '#cd2f2f',
          700: '#9f0f0f',
          800: '#7c0f0f',
          900: '#671212',
          950: '#360505',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
