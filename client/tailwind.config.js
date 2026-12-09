/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Pine green near-black — brand dark (nav, hero, footer, text)
        ink: { DEFAULT: '#18241e', 900: '#101a15', 800: '#20352b', 700: '#2c4a3c' },
        // Warm bone
        cream: { DEFAULT: '#f4eee1', dark: '#e5d8c2' },
        // Terracotta / clay — the accent (token kept named "gold")
        gold: { DEFAULT: '#c65d3b', light: '#dc7e5d', dark: '#9c4526' },
        // Functional accents
        barber: { red: '#a83228', blue: '#35637a' },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        sans: ['Archivo', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { tightish: '-0.01em' },
      boxShadow: {
        card: '0 10px 30px -12px rgba(16,26,21,0.35)',
        lift: '0 28px 60px -24px rgba(16,26,21,0.6)',
        glow: '0 0 0 1px rgba(198,93,59,0.3), 0 18px 50px -18px rgba(198,93,59,0.5)',
        inset: 'inset 0 1px 0 rgba(255,255,255,0.08)',
      },
      keyframes: {
        pole: { '0%': { backgroundPosition: '0 0' }, '100%': { backgroundPosition: '0 -56px' } },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(22px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.94)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-10px) rotate(1.5deg)' },
        },
        'slow-zoom': {
          '0%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.08)' },
        },
      },
      animation: {
        pole: 'pole 1.1s linear infinite',
        'fade-up': 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) both',
        'fade-in': 'fade-in 0.8s ease-out both',
        'scale-in': 'scale-in 0.6s cubic-bezier(0.22,1,0.36,1) both',
        float: 'float 6s ease-in-out infinite',
        'slow-zoom': 'slow-zoom 14s ease-out forwards',
      },
    },
  },
  plugins: [],
};
