/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#050505',
        'surface-light': '#0a0a0a',
        'surface-card': '#0f0f0f',
        'surface-hover': '#141414',
        'surface-border': '#1a1a1a',
        accent: {
          DEFAULT: '#00e5ff',
          dim: '#00b8d4',
          glow: 'rgba(0, 229, 255, 0.15)',
        },
        danger: '#ff3d71',
        success: '#00e676',
        warning: '#ffab00',
      },
      fontFamily: {
        display: ['"Outfit"', 'sans-serif'],
        body: ['"IBM Plex Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
        'fade-up': 'fade-up 0.8s ease-out forwards',
        'slide-in-left': 'slide-in-left 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
        'spotlight': 'spotlight 2s ease 0.75s 1 forwards',
      },
      keyframes: {
        'glow-pulse': {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '1' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(30px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-left': {
          from: { opacity: '0', transform: 'translateX(-20px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'spotlight': {
          '0%': { opacity: '0', transform: 'translate(-72%, -62%) scale(0.5)' },
          '100%': { opacity: '1', transform: 'translate(-50%, -40%) scale(1)' },
        },
      },
    },
  },
  plugins: [],
};