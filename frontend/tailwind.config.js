/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#25304A',
        muted: '#8792A8',
        blue: '#4776E6',
        violet: '#8667E8',
        success: '#16A779',
        danger: '#E85D75',
      },
    },
  },
  plugins: [],
}
