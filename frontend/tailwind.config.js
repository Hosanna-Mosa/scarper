/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#00182f',
        'primary-container': '#0f2d4a',
        secondary: '#006688',
        'secondary-container': '#00c1fd',
        'on-surface': '#1a1c1e',
        'on-surface-variant': '#43474d',
        outline: '#73777e',
        'outline-variant': '#c3c6ce',
        surface: '#faf9fc',
        background: '#faf9fc',
        error: '#ba1a1a',
        'error-container': '#ffdad6',
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '0.5rem',
        xl: '0.75rem',
        full: '9999px',
      },
      spacing: {
        'container-padding': '24px',
        'card-gap': '20px',
      },
      fontFamily: {
        'display-lg': ['Plus Jakarta Sans', 'sans-serif'],
        'display-md': ['Plus Jakarta Sans', 'sans-serif'],
        'body-md': ['Manrope', 'sans-serif'],
        'data-mono': ['Space Grotesk', 'monospace'],
      },
      fontSize: {
        'display-lg': ['2rem', { lineHeight: '2.5rem', fontWeight: '700' }],
        'display-md': ['1.5rem', { lineHeight: '2rem', fontWeight: '700' }],
        'body-md': ['0.875rem', { lineHeight: '1.25rem' }],
      },
    },
  },
  plugins: [],
};
