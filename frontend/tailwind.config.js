/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        space: {
          bg: "#050811",
          card: "rgba(13, 19, 36, 0.75)",
          border: "rgba(0, 240, 255, 0.15)",
          cyan: "#00F0FF",
          alert: "#FF2E63",
          warning: "#FF9F1C",
          success: "#00E676",
          accent: "#7928CA"
        }
      },
      animation: {
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px #00F0FF, 0 0 10px #00F0FF' },
          '100%': { boxShadow: '0 0 20px #00F0FF, 0 0 30px #00F0FF' },
        }
      }
    },
  },
  plugins: [],
}
