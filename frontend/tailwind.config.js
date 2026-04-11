/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        accent: {
          primary:   '#6366f1',
          secondary: '#8b5cf6',
          tertiary:  '#06b6d4',
          success:   '#10b981',
          warning:   '#f59e0b',
          danger:    '#ef4444',
        },
        surface: {
          DEFAULT: '#0f172a',
          card:    'rgba(15,23,42,0.7)',
          hover:   'rgba(15,23,42,0.9)',
        },
        border: {
          DEFAULT: 'rgba(99,102,241,0.15)',
          glow:    'rgba(99,102,241,0.4)',
        },
      },
      animation: {
        'pulse-dot': 'pulse-dot 2s ease-in-out infinite',
        'fade-in-up': 'fadeInUp 0.5s ease forwards',
        'slide-in-left': 'slideInLeft 0.4s ease forwards',
        'float': 'float 3s ease-in-out infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
      keyframes: {
        'pulse-dot': {
          '0%,100%': { opacity:'1', transform:'scale(1)' },
          '50%': { opacity:'0.6', transform:'scale(1.2)' },
        },
        fadeInUp: {
          from: { opacity:'0', transform:'translateY(20px)' },
          to:   { opacity:'1', transform:'translateY(0)' },
        },
        slideInLeft: {
          from: { opacity:'0', transform:'translateX(-20px)' },
          to:   { opacity:'1', transform:'translateX(0)' },
        },
        float: {
          '0%,100%': { transform:'translateY(0px)' },
          '50%': { transform:'translateY(-8px)' },
        },
      },
      boxShadow: {
        'glow':        '0 0 40px rgba(99,102,241,0.3)',
        'glow-sm':     '0 0 20px rgba(99,102,241,0.2)',
        'glow-success':'0 0 30px rgba(16,185,129,0.3)',
        'card':        '0 4px 24px rgba(0,0,0,0.4)',
      },
    },
  },
  plugins: [],
};
