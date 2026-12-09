/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        field: {
          50: '#f3f8f3',
          100: '#e4efe4',
          200: '#c9dfcb',
          300: '#9fc6a5',
          400: '#6ca575',
          500: '#478653',
          600: '#327247',
          700: '#246B45',
          800: '#1f5639',
          900: '#1b402e',
        },
        earth: '#f7f8f5',
        ink: '#1b2a20',
        muted: '#708076',
        line: '#e5ebe5',
      },
      boxShadow: {
        card: '0 8px 28px rgba(30, 61, 39, 0.055)',
        soft: '0 3px 12px rgba(30, 61, 39, 0.045)',
      },
      borderRadius: {
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
