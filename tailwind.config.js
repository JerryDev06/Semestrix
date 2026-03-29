/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg:           '#0a0a0f',
        surface:      '#13131a',
        'surface-2':  '#1a1a24',
        'surface-3':  '#1f1f2e',
        accent:       '#c8f25a',
        blue:         '#7eb3ff',
        orange:       '#ff9f5a',
        green:        '#5affa0',
        red:          '#ff6b6b',
        yellow:       '#ffd166',
      },
      fontFamily: {
        head: ['Syne', 'sans-serif'],
        body: ['Space Grotesk', 'sans-serif'],
        mono: ['DM Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
