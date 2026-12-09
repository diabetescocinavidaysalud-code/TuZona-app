/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF4EC',
          100: '#FFE6D5',
          200: '#FFC9A6',
          300: '#FFA66E',
          400: '#FF8541',
          500: '#FF6B1A',
          600: '#F04E00',
          700: '#C73E00',
          800: '#9E3200',
          900: '#762600',
        },
        emerald2: {
          100: '#D1FAE5',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,0.06), 0 4px 16px rgba(15,23,42,0.08)',
        float: '0 -4px 24px rgba(15,23,42,0.12)',
      },
    },
  },
  plugins: [],
};
