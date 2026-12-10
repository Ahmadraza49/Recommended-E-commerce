/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0B0B0D',
          soft: '#141417',
          surface: '#1B1B1F',
        },
        paper: {
          DEFAULT: '#FAFAFA',
          soft: '#F2F2F3',
        },
        signal: {
          DEFAULT: '#2E5CFF',
          dim: '#1E3FB8',
          glow: '#7C9CFF',
        },
        slate: {
          150: '#E4E4E7',
          450: '#8A8A94',
          550: '#71717A',
        },
      },
      fontFamily: {
        display: ['"General Sans"', 'Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.045em',
      },
      keyframes: {
        typewriter: {
          '0%': { width: '0ch' },
          '70%': { width: '38ch' },
          '100%': { width: '38ch' },
        },
        blink: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0 },
        },
        pulseGlow: {
          '0%, 100%': { opacity: 0.4, transform: 'scale(1)' },
          '50%': { opacity: 0.8, transform: 'scale(1.06)' },
        },
        fireShift: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        flicker: {
          '0%, 100%': { transform: 'scale(1) rotate(-2deg)', filter: 'brightness(1)' },
          '25%': { transform: 'scale(1.08) rotate(2deg)', filter: 'brightness(1.2)' },
          '50%': { transform: 'scale(0.96) rotate(-1deg)', filter: 'brightness(0.95)' },
          '75%': { transform: 'scale(1.1) rotate(3deg)', filter: 'brightness(1.25)' },
        },
        ember: {
          '0%': { transform: 'translateY(0) scale(1)', opacity: 0 },
          '15%': { opacity: 1 },
          '100%': { transform: 'translateY(-46px) scale(0.2)', opacity: 0 },
        },
      },
      animation: {
        typewriter: 'typewriter 3.2s steps(38) 0.6s infinite alternate',
        blink: 'blink 0.9s step-end infinite',
        pulseGlow: 'pulseGlow 4s ease-in-out infinite',
        fireShift: 'fireShift 3s ease-in-out infinite',
        flicker: 'flicker 1.1s ease-in-out infinite',
        ember: 'ember 1.8s ease-out infinite',
      },
    },
  },
  plugins: [],
}
