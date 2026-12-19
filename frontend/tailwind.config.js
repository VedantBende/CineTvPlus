/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Class-based light/dark theme switching
  theme: {
    screens: {
      'xs': '480px',
      'sm': '640px',
      'md': '768px',
      'lg': '1024px',
      'xl': '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        bone: '#F5F2EB',
        paper: '#FFFDF8',
        ink: '#181715',
        obsidian: '#111110',
        charcoal: '#1B1A18',
        charcoalLight: '#262421',
        terracotta: '#C84B31',
        terracottaDark: '#A83B24',
        sage: '#3D6B59',
        ochre: '#B87D3B',
        // Legacy aliases mapped cleanly to Kinetic Journal tokens
        netflix: {
          red: 'var(--kj-accent, #C84B31)',
          black: 'var(--kj-bg, #111110)',
          gray: 'var(--kj-surface, #1B1A18)',
        },
        accent: {
          red: '#C84B31',
        }
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        cursive: ['"Dancing Script"', 'cursive'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      opacity: {
        8: '0.08',
        12: '0.12',
      },
    },
  },
  plugins: [],
};
