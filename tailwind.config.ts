import type { Config } from 'tailwindcss';

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

// The palette replaces Tailwind's defaults on purpose: a class such as `bg-zinc-900` or
// `rounded-2xl` produces no CSS, so every page stays on the tokens described in DESIGN.md.
const config: Config = {
  content: ['./components/**/*.{ts,tsx}', './app/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#ffffff',
      forest: { DEFAULT: token('forest'), line: token('forest-line') },
      lime: { DEFAULT: token('lime'), strong: token('lime-strong'), soft: token('lime-soft') },
      paper: token('paper'),
      surface: token('surface'),
      sunken: token('sunken'),
      ink: token('ink'),
      muted: token('muted'),
      'muted-on-dark': token('muted-on-dark'),
      line: token('line'),
      control: token('control'),
      moss: token('moss'),
      danger: { DEFAULT: token('danger'), soft: token('danger-soft') },
      caution: { DEFAULT: token('caution'), soft: token('caution-soft') },
    },
    borderRadius: {
      none: '0',
      sm: '2px',
      DEFAULT: '4px',
      md: '6px',
      lg: '8px',
      full: '9999px',
    },
    boxShadow: {
      none: 'none',
      // Only for things that float above the page: menus, sheets, map popups.
      overlay: '0 12px 32px -8px rgb(24 38 32 / 0.28)',
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'var(--font-jp)'],
        display: ['var(--font-display)', 'var(--font-jp)'],
      },
    },
  },
  plugins: [],
};

export default config;
