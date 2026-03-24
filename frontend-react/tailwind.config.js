/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'deep': '#050511',
        'grad-1': '#0f172a',
        'grad-2': '#1e1b4b',
        'accent-cyan': '#22d3ee',
        'accent-purple': '#c084fc',
        'accent-lime': '#a3e635',
        'accent-danger': '#f87171',
        'severity-high': '#f87171',
        'severity-medium': '#fbbf24',
        'severity-low': '#a3e635',
        'glass-bg': 'rgba(255, 255, 255, 0.05)',
        'glass-border': 'rgba(255, 255, 255, 0.1)',
        'glass-highlight': 'rgba(255, 255, 255, 0.2)',
        'text-main': '#ffffff',
        'text-muted': 'rgba(255, 255, 255, 0.6)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        'glass': '30px',
        'dock': '24px',
        'dropdown': '20px',
      },
      animation: {
        'float-orb': 'floatOrb 20s infinite ease-in-out',
        'pulse-dot': 'pulseDot 2s infinite',
        'ripple': 'ripple 1.5s infinite',
        'spin-fast': 'spin 0.8s linear infinite',
      },
      keyframes: {
        floatOrb: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '33%': { transform: 'translate(30px, 50px) scale(1.1)' },
          '66%': { transform: 'translate(-20px, 20px) scale(0.9)' },
        },
        pulseDot: {
          '0%': { boxShadow: '0 0 0 0 rgba(163, 230, 53, 0.4)' },
          '70%': { boxShadow: '0 0 0 10px rgba(163, 230, 53, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(163, 230, 53, 0)' },
        },
        ripple: {
          '0%': { transform: 'scale(0.8)', opacity: '1' },
          '100%': { transform: 'scale(1.5)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
}
