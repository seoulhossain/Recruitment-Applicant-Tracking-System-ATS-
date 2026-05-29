/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Work Sans"', 'sans-serif'],
        display: ['"Fraunces"', '"Work Sans"', 'serif'],
      },
      colors: {
        ink: '#10141f',
        surface: '#f6f0e8',
        mist: '#fbf6ef',
        dune: '#d9c8b3',
        copper: '#d16a43',
        lagoon: '#1f6b7a',
        sage: '#4e7a63',
        sun: '#f2b874',
        cloud: '#efe6da',
      },
      boxShadow: {
        soft: '0 20px 55px -35px rgba(15, 23, 42, 0.55)',
        card: '0 26px 60px -45px rgba(15, 23, 42, 0.6)',
        glow: '0 0 0 1px rgba(255, 255, 255, 0.6), 0 18px 45px -35px rgba(15, 23, 42, 0.65)',
      },
      keyframes: {
        drift: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '100% 50%' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.45' },
          '50%': { opacity: '0.9' },
        },
      },
      animation: {
        drift: 'drift 10s ease-in-out infinite',
        rise: 'rise 0.7s ease forwards',
        shimmer: 'shimmer 7s ease-in-out infinite',
        pulseGlow: 'pulseGlow 8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}

