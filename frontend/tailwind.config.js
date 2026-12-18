/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: v('paper'),
        panel: v('panel'),
        ink: v('ink'),
        ink2: v('ink2'),
        mute: v('mute'),
        rule: v('rule'),
        cobalt: v('cobalt'),
        risk: v('risk'),
        caution: v('caution'),
        nominal: v('nominal'),
        sky: v('sky'),
      },
      fontFamily: {
        sans: ['Archivo', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        blink: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.25 } },
        rise: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        sweep: { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        blink: 'blink 1.2s steps(2, start) infinite',
        rise: 'rise .45s cubic-bezier(.2,.7,.2,1) both',
        sweep: 'sweep 4s linear infinite',
      },
    },
  },
  plugins: [],
};
